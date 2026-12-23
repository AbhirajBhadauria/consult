CREATE OR REPLACE FUNCTION consult_private.get_matched_questions(p_feed text DEFAULT 'to_answer'::text, p_limit integer DEFAULT 20)
 RETURNS TABLE(id uuid, title text, description text, platform text, category text, topic text, status text, answer_count bigint, match_score integer, match_reasons text[], created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare

  v_user_id uuid;
  v_seller_id uuid;

  v_platform text;
  v_platforms text[];
  v_expertise text[];
  v_category text;
  v_order_band text;

begin

  -- Authentication

  v_user_id := auth.uid();

  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  -- Validate feed type

  if p_feed is null or
     p_feed not in ('to_answer', 'like_you')
  then
    raise exception 'Invalid feed type';
  end if;

  -- Load current seller profile

  select
    sc.id,
    sc.platform,
    sc.category,
    sc.order_band, sc.platforms

  into
    v_seller_id,
    v_platform,
    v_category,
    v_order_band, v_platforms

  from public.seller_cards sc

  where sc.user_id = v_user_id;

  if v_seller_id is null then
    raise exception 'Seller profile not found';
  end if;

  select p.expertise into v_expertise from public.profiles p where p.id=v_user_id and not p.is_suspended;
  if not found then raise exception 'Account unavailable'; end if;
  -- Find topics previously answered by seller

  return query

  with seller_topics as (

    select distinct q.topic

    from public.answers a

    join public.questions q
      on q.id = a.question_id

    where a.seller_id = v_seller_id and not a.is_hidden and not q.is_hidden

  ),

  -- Calculate individual matching scores

  scored_questions as (

    select

      q.id,
      q.title,
      q.description,
      q.platform,
      q.category,
      q.topic,
      q.status,
      q.created_at,

      case
        when q.platform = v_platform or q.platform=any(v_platforms)
        then 35
        else 0
      end as platform_score,

      case
        when q.category = v_category
        then 25
        else 0
      end as category_score,

      case
        when sc.order_band = v_order_band
        then 15
        else 0
      end as order_score,

      case
        when q.topic=any(v_expertise) or exists (
          select 1
          from seller_topics st
          where st.topic = q.topic
        )
        then 15
        else 0
      end as topic_score,

      case
        when q.created_at >= now() - interval '7 days'
        then 10

        when q.created_at >= now() - interval '30 days'
        then 5

        else 0
      end as freshness_score

    from public.questions q

    join public.seller_cards sc
      on sc.id = q.seller_id

    where

      q.seller_id <> v_seller_id

      and (

        p_feed = 'like_you'

        or (

          p_feed = 'to_answer'

          and q.status = 'open'

          and not exists (

            select 1
            from public.answers a

            where a.question_id = q.id
              and a.seller_id = v_seller_id

          )

        )

      )

  ),

  -- Combine matching scores

  ranked_questions as (

    select

      sq.*,

      (
        sq.platform_score +
        sq.category_score +
        sq.order_score +
        sq.topic_score +
        sq.freshness_score +
        case when exists(select 1 from public.answers aa join public.questions qq on qq.accepted_answer_id=aa.id left join consult_private.outcomes oo on oo.question_id=qq.id where aa.seller_id=v_seller_id and qq.topic=sq.topic and not aa.is_hidden and not qq.is_hidden and (oo.result='worked' or aa.owner_helpful)) then 10 else 0 end
      )::integer as total_score

    from scored_questions sq

  )

  -- Return recommended questions

  select

    r.id,
    r.title,
    r.description,
    r.platform,
    r.category,
    r.topic,
    r.status,

    (
      select count(*)
      from public.answers a
      where a.question_id = r.id and not a.is_hidden
    ) as answer_count,

    least(r.total_score,100) as match_score,

    array_remove(

      array[

        case
          when r.platform_score > 0
          then 'Same marketplace'
          else null
        end,

        case
          when r.category_score > 0
          then 'Same product category'
          else null
        end,

        case
          when r.order_score > 0
          then 'Similar order volume'
          else null
        end,

        case
          when r.topic_score > 0
          then 'Previously answered topic'
          else null
        end,

        case
          when r.freshness_score = 10
          then 'Recently posted'
          else null
        end

      ]::text[],

      null

    ) as match_reasons,

    r.created_at

  from ranked_questions r

  where

    r.total_score >= 25

    and (

      p_feed = 'to_answer'

      or r.platform_score > 0

      or r.category_score > 0

    )

  order by

    r.total_score desc,
    r.created_at desc,
    r.id

  limit least(
    greatest(coalesce(p_limit, 20), 1),
    50
  );

end;
$function$;
