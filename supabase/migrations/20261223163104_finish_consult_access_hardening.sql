CREATE OR REPLACE FUNCTION consult_private.get_thread(p_question uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$

select jsonb_build_object(

  'id', q.id,
  'title', q.title,
  'description', q.description,
  'platform', q.platform,
  'category', q.category,
  'topic', q.topic,
  'status', q.status,

  'is_owner', s.user_id = auth.uid(),

  'accepted_answer_id', q.accepted_answer_id,
  'seller_card', consult_private.seller_card_json(s.id),
  'privacy_mode', q.privacy_mode,
  'public_library_opt_in',q.public_library_opt_in,

  'display_name',
    case
      when q.identity_mode = 'public'
      then coalesce(
        nullif(consult_private.redact(p.public_name,p.id,'masked'), ''),
        'Seller'
      )
      else coalesce(
        'Anonymous Seller',
        'Anonymous Seller'
      )
    end,

  'me_too_count', (
    select count(*)
    from public.me_too m
    where m.question_id = q.id
  ),

  'has_me_too', exists (
    select 1
    from public.me_too m
    where m.question_id = q.id
    and m.user_id = auth.uid()
  ),

  'answers', coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(

          'id', a.id,
          'content', a.content,
          'seller_card', consult_private.seller_card_json(ss.id),
          'owner_helpful', a.owner_helpful,
          'is_author', ss.user_id=auth.uid(),
          'public_library_opt_in',a.public_library_opt_in,

          'display_name',
            case
              when a.identity_mode = 'public'
              then coalesce(
                nullif(consult_private.redact(ap.public_name,ap.id,'masked'), ''),
                'Seller'
              )
              else coalesce(
                'Anonymous Seller',
                'Anonymous Seller'
              )
            end,

          'vote_count', (
            select count(*)
            from public.votes v
            where v.answer_id = a.id
          ),

          'has_voted', exists (
            select 1
            from public.votes v
            where v.answer_id = a.id
            and v.user_id = auth.uid()
          ),

          'created_at', a.created_at

        )
        order by (a.id=q.accepted_answer_id) desc nulls last, a.owner_helpful desc, (select count(*) from public.votes v where v.answer_id=a.id) desc, a.created_at asc
      )

      from public.answers a

      join public.seller_cards ss
        on ss.id = a.seller_id

      join public.profiles ap
        on ap.id = ss.user_id

      where a.question_id = q.id
      and a.is_hidden is not true
    ),
    '[]'::jsonb
  )

)

from public.questions q

join public.seller_cards s
  on s.id = q.seller_id

join public.profiles p
  on p.id = s.user_id

where q.id = p_question
and auth.uid() is not null
and q.is_hidden is not true;

$function$;
-- AI quota also checks active, email-confirmed accounts.
create or replace function consult_private.consume_ai_request() returns boolean language plpgsql security definer set search_path='' as $$
declare allowed boolean;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=auth.uid() and not p.is_suspended and u.email_confirmed_at is not null) then return false; end if;
 insert into public.ai_usage as usage(user_id,usage_date,requests) values(auth.uid(),current_date,1)
 on conflict(user_id,usage_date) do update set requests=usage.requests+1 where usage.requests<20 returning true into allowed;
 return coalesce(allowed,false);
end $$;

-- Prevent verification uploads by suspended or unonboarded accounts and constrain file names.
create or replace function consult_private.can_upload_verification() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p join public.seller_cards s on s.user_id=p.id where p.id=auth.uid() and not p.is_suspended and not coalesce(s.verified,false))
 and not exists(select 1 from consult_private.verification_requests v where v.user_id=auth.uid() and v.status='pending');
$$;
revoke execute on function consult_private.can_upload_verification() from public,anon,authenticated;
grant execute on function consult_private.can_upload_verification() to authenticated;
drop policy if exists consult_verification_upload on storage.objects;
create policy consult_verification_upload on storage.objects for insert to authenticated
with check(bucket_id='seller-verification' and (storage.foldername(name))[1]=auth.uid()::text and cardinality(storage.foldername(name))=1
 and storage.filename(name) ~ '^[0-9a-f-]{36}\.(png|jpg|webp)$' and consult_private.can_upload_verification());
notify pgrst,'reload schema';
