-- Add three authenticated personal library views without changing the community feed.
-- Keep the public security-invoker wrapper, return type, and legacy status values intact.
begin;

CREATE OR REPLACE FUNCTION consult_private.get_library_questions(p_search text DEFAULT ''::text, p_platform text DEFAULT 'all'::text, p_topic text DEFAULT 'all'::text, p_status text DEFAULT 'all'::text, p_sort text DEFAULT 'latest'::text, p_limit integer DEFAULT 20, p_offset integer DEFAULT 0)
 RETURNS TABLE(id uuid, title text, description text, platform text, category text, topic text, status text, answer_count bigint, helpful_count bigint, accepted_solution text, created_at timestamp with time zone, solution_date timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  -- Require authentication

  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  -- Validate filters

  if p_status is null or
     p_status not in ('all', 'open', 'resolved', 'replies', 'my_questions', 'received_replies', 'my_answers')
  then
    raise exception 'Invalid status';
  end if;

  if p_sort is null or
     p_sort not in ('latest', 'popular', 'discussed')
  then
    raise exception 'Invalid sort option';
  end if;

  return query

  with library_data as (

    select

      q.id,
      q.title,
      q.description,
      q.platform,
      q.category,
      q.topic,
      q.status,
      q.created_at,

      (
        select count(*)
        from public.answers a
        where a.question_id = q.id and not a.is_hidden
      ) as answer_count,

      (
        select count(*)
        from public.votes v
        join public.answers a
          on a.id = v.answer_id
        where a.question_id = q.id and not a.is_hidden
      ) as helpful_count,

      accepted.content as accepted_solution,

      accepted.created_at as solution_date

    from public.questions q

    join public.seller_cards question_owner
      on question_owner.id = q.seller_id

    left join public.answers accepted
      on accepted.id = q.accepted_answer_id
      and accepted.question_id = q.id
      and q.status = 'resolved' and not accepted.is_hidden

    where not q.is_hidden and

      (
        coalesce(p_platform, 'all') = 'all'
        or q.platform = p_platform
      )

      and (
        coalesce(p_topic, 'all') = 'all'
        or q.topic = p_topic
      )

      and (
        p_status = 'all'
        or (p_status in ('open', 'resolved') and q.status = p_status)
        or (p_status = 'my_questions' and question_owner.user_id = auth.uid())
        or (p_status = 'received_replies' and question_owner.user_id = auth.uid() and exists (
          select 1
          from public.answers received_answer
          join public.seller_cards replying_seller on replying_seller.id = received_answer.seller_id
          where received_answer.question_id = q.id
            and not received_answer.is_hidden
            and replying_seller.user_id <> auth.uid()
        ))
        or (p_status in ('replies', 'my_answers') and exists (
          select 1
          from public.answers own_answer
          join public.seller_cards own_seller on own_seller.id = own_answer.seller_id
          where own_answer.question_id = q.id
            and not own_answer.is_hidden
            and own_seller.user_id = auth.uid()
        ))
      )

      and (

        coalesce(trim(p_search), '') = ''

        or strpos(
          lower(q.title),
          lower(left(trim(p_search), 200))
        ) > 0

        or strpos(
          lower(q.description),
          lower(left(trim(p_search), 200))
        ) > 0

        or strpos(
          lower(coalesce(q.topic, '')),
          lower(left(trim(p_search), 200))
        ) > 0

        or exists (
          select 1
          from public.answers a
          where a.question_id = q.id and not a.is_hidden
          and strpos(
            lower(a.content),
            lower(left(trim(p_search), 200))
          ) > 0
        )

      )

  )

  select

    ld.id,
    ld.title,
    ld.description,
    ld.platform,
    ld.category,
    ld.topic,
    ld.status,
    ld.answer_count,
    ld.helpful_count,
    ld.accepted_solution,
    ld.created_at,
    ld.solution_date

  from library_data ld

  order by

    case
      when p_sort = 'popular'
      then ld.helpful_count
    end desc nulls last,

    case
      when p_sort = 'discussed'
      then ld.answer_count
    end desc nulls last,

    ld.created_at desc,
    ld.id

  limit least(
    greatest(coalesce(p_limit, 20), 1),
    50
  )

  offset greatest(
    coalesce(p_offset, 0),
    0
  );

end;
$function$;

notify pgrst, 'reload schema';
commit;
