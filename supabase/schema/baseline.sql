-- Structure-only snapshot of Consult before backend upgrade. No user data or secrets.

-- For a fresh Supabase project only. Live project already contains this schema.

create schema if not exists consult_private;

create extension if not exists pg_trgm with schema extensions;

set check_function_bodies = off;

set search_path = public, extensions, pg_catalog;

create table "public"."admin_action_logs" (
  "id" uuid default gen_random_uuid() not null,
  "admin_id" uuid,
  "action" text not null,
  "target_id" uuid not null,
  "reason" text not null,
  "created_at" timestamp with time zone default now() not null
);

alter table "public"."admin_action_logs" enable row level security;

revoke all on "public"."admin_action_logs" from anon, authenticated;

create table "public"."admin_users" (
  "user_id" uuid not null,
  "created_at" timestamp with time zone default now() not null
);

alter table "public"."admin_users" enable row level security;

revoke all on "public"."admin_users" from anon, authenticated;

create table "public"."ai_usage" (
  "user_id" uuid not null,
  "usage_date" date default CURRENT_DATE not null,
  "requests" integer default 0 not null
);

alter table "public"."ai_usage" enable row level security;

revoke all on "public"."ai_usage" from anon, authenticated;

create table "public"."answers" (
  "id" uuid default gen_random_uuid() not null,
  "question_id" uuid not null,
  "seller_id" uuid not null,
  "content" text not null,
  "created_at" timestamp with time zone default now(),
  "identity_mode" text default 'anonymous'::text not null,
  "is_hidden" boolean default false not null
);

alter table "public"."answers" enable row level security;

revoke all on "public"."answers" from anon, authenticated;

create table "public"."content_reports" (
  "id" uuid default gen_random_uuid() not null,
  "reporter_id" uuid not null,
  "question_id" uuid,
  "answer_id" uuid,
  "reason" text not null,
  "details" text,
  "status" text default 'pending'::text not null,
  "reviewed_by" uuid,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone default now() not null
);

alter table "public"."content_reports" enable row level security;

revoke all on "public"."content_reports" from anon, authenticated;

create table "public"."me_too" (
  "id" uuid default gen_random_uuid() not null,
  "question_id" uuid not null,
  "user_id" uuid not null,
  "created_at" timestamp with time zone default now()
);

alter table "public"."me_too" enable row level security;

revoke all on "public"."me_too" from anon, authenticated;

create table "public"."notifications" (
  "id" uuid default gen_random_uuid() not null,
  "user_id" uuid not null,
  "type" text not null,
  "title" text not null,
  "message" text not null,
  "question_id" uuid not null,
  "answer_id" uuid,
  "is_read" boolean default false not null,
  "created_at" timestamp with time zone default now() not null
);

alter table "public"."notifications" enable row level security;

revoke all on "public"."notifications" from anon, authenticated;

create table "public"."profiles" (
  "id" uuid not null,
  "full_name" text,
  "business_name" text,
  "platform" text,
  "category" text,
  "city" text,
  "monthly_orders" text,
  "team_size" text,
  "shipping_method" text,
  "created_at" timestamp with time zone default now(),
  "public_name" text,
  "anonymous_name" text default 'Anonymous Seller'::text,
  "default_identity" text default 'anonymous'::text not null,
  "is_suspended" boolean default false not null
);

alter table "public"."profiles" enable row level security;

revoke all on "public"."profiles" from anon, authenticated;

create table "public"."questions" (
  "id" uuid default gen_random_uuid() not null,
  "seller_id" uuid not null,
  "title" text not null,
  "description" text not null,
  "platform" text,
  "category" text,
  "topic" text,
  "status" text default 'open'::text,
  "created_at" timestamp with time zone default now(),
  "identity_mode" text default 'anonymous'::text not null,
  "accepted_answer_id" uuid,
  "resolved_at" timestamp with time zone,
  "is_hidden" boolean default false not null
);

alter table "public"."questions" enable row level security;

revoke all on "public"."questions" from anon, authenticated;

create table "public"."seller_cards" (
  "id" uuid default gen_random_uuid() not null,
  "user_id" uuid not null,
  "platform" text,
  "category" text,
  "order_band" text,
  "region" text,
  "verified" boolean default false,
  "created_at" timestamp with time zone default now()
);

alter table "public"."seller_cards" enable row level security;

revoke all on "public"."seller_cards" from anon, authenticated;

create table "public"."votes" (
  "id" uuid default gen_random_uuid() not null,
  "answer_id" uuid not null,
  "user_id" uuid not null,
  "created_at" timestamp with time zone default now()
);

alter table "public"."votes" enable row level security;

revoke all on "public"."votes" from anon, authenticated;

alter table "public"."answers" add constraint "answers_identity_mode_check" CHECK ((identity_mode = ANY (ARRAY['public'::text, 'anonymous'::text])));

alter table "public"."content_reports" add constraint "content_reports_check" CHECK ((((question_id IS NOT NULL) AND (answer_id IS NULL)) OR ((question_id IS NULL) AND (answer_id IS NOT NULL))));

alter table "public"."content_reports" add constraint "content_reports_details_check" CHECK ((length(details) <= 1000));

alter table "public"."content_reports" add constraint "content_reports_reason_check" CHECK ((reason = ANY (ARRAY['Spam'::text, 'Harassment'::text, 'Misleading Information'::text, 'Personal Information'::text, 'Inappropriate Content'::text, 'Other'::text])));

alter table "public"."content_reports" add constraint "content_reports_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'reviewed'::text, 'dismissed'::text])));

alter table "public"."notifications" add constraint "notifications_type_check" CHECK ((type = ANY (ARRAY['new_answer'::text, 'accepted_answer'::text, 'helpful_vote'::text])));

alter table "public"."profiles" add constraint "profiles_default_identity_check" CHECK ((default_identity = ANY (ARRAY['public'::text, 'anonymous'::text])));

alter table "public"."questions" add constraint "questions_identity_mode_check" CHECK ((identity_mode = ANY (ARRAY['public'::text, 'anonymous'::text])));

alter table "public"."questions" add constraint "questions_status_check" CHECK ((status = ANY (ARRAY['open'::text, 'resolved'::text])));

alter table "public"."admin_action_logs" add constraint "admin_action_logs_pkey" PRIMARY KEY (id);

alter table "public"."admin_users" add constraint "admin_users_pkey" PRIMARY KEY (user_id);

alter table "public"."ai_usage" add constraint "ai_usage_pkey" PRIMARY KEY (user_id, usage_date);

alter table "public"."answers" add constraint "answers_pkey" PRIMARY KEY (id);

alter table "public"."content_reports" add constraint "content_reports_pkey" PRIMARY KEY (id);

alter table "public"."me_too" add constraint "me_too_pkey" PRIMARY KEY (id);

alter table "public"."notifications" add constraint "notifications_pkey" PRIMARY KEY (id);

alter table "public"."profiles" add constraint "profiles_pkey" PRIMARY KEY (id);

alter table "public"."questions" add constraint "questions_pkey" PRIMARY KEY (id);

alter table "public"."seller_cards" add constraint "seller_cards_pkey" PRIMARY KEY (id);

alter table "public"."votes" add constraint "votes_pkey" PRIMARY KEY (id);

alter table "public"."me_too" add constraint "me_too_question_id_user_id_key" UNIQUE (question_id, user_id);

alter table "public"."seller_cards" add constraint "seller_cards_user_id_key" UNIQUE (user_id);

alter table "public"."votes" add constraint "votes_answer_id_user_id_key" UNIQUE (answer_id, user_id);

alter table "public"."admin_action_logs" add constraint "admin_action_logs_admin_id_fkey" FOREIGN KEY (admin_id) REFERENCES auth.users(id) ON DELETE SET NULL;

alter table "public"."admin_users" add constraint "admin_users_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table "public"."ai_usage" add constraint "ai_usage_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table "public"."answers" add constraint "answers_question_id_fkey" FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;

alter table "public"."answers" add constraint "answers_seller_id_fkey" FOREIGN KEY (seller_id) REFERENCES seller_cards(id);

alter table "public"."content_reports" add constraint "content_reports_answer_id_fkey" FOREIGN KEY (answer_id) REFERENCES answers(id) ON DELETE CASCADE;

alter table "public"."content_reports" add constraint "content_reports_question_id_fkey" FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;

alter table "public"."content_reports" add constraint "content_reports_reporter_id_fkey" FOREIGN KEY (reporter_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table "public"."content_reports" add constraint "content_reports_reviewed_by_fkey" FOREIGN KEY (reviewed_by) REFERENCES auth.users(id) ON DELETE SET NULL;

alter table "public"."me_too" add constraint "me_too_question_id_fkey" FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;

alter table "public"."me_too" add constraint "me_too_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table "public"."notifications" add constraint "notifications_answer_id_fkey" FOREIGN KEY (answer_id) REFERENCES answers(id) ON DELETE CASCADE;

alter table "public"."notifications" add constraint "notifications_question_id_fkey" FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;

alter table "public"."notifications" add constraint "notifications_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table "public"."profiles" add constraint "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table "public"."questions" add constraint "questions_accepted_answer_id_fkey" FOREIGN KEY (accepted_answer_id) REFERENCES answers(id) ON DELETE SET NULL;

alter table "public"."questions" add constraint "questions_seller_id_fkey" FOREIGN KEY (seller_id) REFERENCES seller_cards(id);

alter table "public"."seller_cards" add constraint "seller_cards_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

alter table "public"."votes" add constraint "votes_answer_id_fkey" FOREIGN KEY (answer_id) REFERENCES answers(id) ON DELETE CASCADE;

alter table "public"."votes" add constraint "votes_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX questions_title_trgm_idx ON public.questions USING gin (title gin_trgm_ops);

CREATE INDEX questions_description_trgm_idx ON public.questions USING gin (description gin_trgm_ops);

CREATE INDEX questions_platform_idx ON public.questions USING btree (platform);

CREATE INDEX questions_topic_idx ON public.questions USING btree (topic);

CREATE INDEX questions_seller_idx ON public.questions USING btree (seller_id);

CREATE INDEX questions_category_idx ON public.questions USING btree (category);

CREATE INDEX questions_status_idx ON public.questions USING btree (status);

CREATE INDEX questions_created_idx ON public.questions USING btree (created_at DESC);

CREATE INDEX library_platform_idx ON public.questions USING btree (platform);

CREATE INDEX library_topic_idx ON public.questions USING btree (topic);

CREATE INDEX library_status_idx ON public.questions USING btree (status);

CREATE INDEX library_created_idx ON public.questions USING btree (created_at DESC);

CREATE INDEX answers_seller_idx ON public.answers USING btree (seller_id);

CREATE INDEX answers_question_idx ON public.answers USING btree (question_id);

CREATE INDEX library_answers_idx ON public.answers USING btree (question_id);

CREATE INDEX library_votes_idx ON public.votes USING btree (answer_id);

CREATE UNIQUE INDEX unique_question_report ON public.content_reports USING btree (reporter_id, question_id) WHERE (question_id IS NOT NULL);

CREATE UNIQUE INDEX unique_answer_report ON public.content_reports USING btree (reporter_id, answer_id) WHERE (answer_id IS NOT NULL);

CREATE INDEX reports_status_index ON public.content_reports USING btree (status, created_at DESC);

CREATE INDEX notifications_user_index ON public.notifications USING btree (user_id, created_at DESC);

CREATE INDEX notifications_unread_index ON public.notifications USING btree (user_id, is_read);

CREATE OR REPLACE FUNCTION consult_private.accept_answer(p_question uuid, p_answer uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
begin

  if v_user is null then
    raise exception 'Please log in first';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = v_user
    and is_suspended = false
  ) then
    raise exception 'Account unavailable';
  end if;

  perform 1
  from public.questions q
  join public.seller_cards s
    on s.id = q.seller_id
  where q.id = p_question
  and s.user_id = v_user
  and q.status = 'open'
  and q.is_hidden is not true
  for update of q;

  if not found then
    raise exception
      'Only the question owner can accept an answer to an open discussion';
  end if;

  perform 1
  from public.answers
  where id = p_answer
  and question_id = p_question
  and is_hidden is not true
  for update;

  if not found then
    raise exception 'Invalid answer';
  end if;

  update public.questions
  set
    accepted_answer_id = p_answer,
    status = 'resolved',
    resolved_at = now()
  where id = p_question;

  return true;

end;
$function$;

revoke execute on function consult_private.accept_answer(p_question uuid, p_answer uuid) from public, anon, authenticated;

grant execute on function consult_private.accept_answer(p_question uuid, p_answer uuid) to authenticated;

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

  'display_name',
    case
      when q.identity_mode = 'public'
      then coalesce(
        nullif(p.public_name, ''),
        'Seller'
      )
      else coalesce(
        nullif(p.anonymous_name, ''),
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

          'display_name',
            case
              when a.identity_mode = 'public'
              then coalesce(
                nullif(ap.public_name, ''),
                'Seller'
              )
              else coalesce(
                nullif(ap.anonymous_name, ''),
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
        order by a.created_at asc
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

revoke execute on function consult_private.get_thread(p_question uuid) from public, anon, authenticated;

grant execute on function consult_private.get_thread(p_question uuid) to authenticated;

CREATE OR REPLACE FUNCTION consult_private.toggle_me_too(p_question uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
begin

  if v_user is null then
    raise exception 'Please log in first';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = v_user
    and is_suspended = false
  ) then
    raise exception 'Account unavailable';
  end if;

  perform 1
  from public.questions
  where id = p_question
  and is_hidden is not true
  for update;

  if not found then
    raise exception 'Question not found';
  end if;

  delete from public.me_too
  where question_id = p_question
  and user_id = v_user;

  if found then
    return false;
  end if;

  insert into public.me_too (
    question_id,
    user_id
  )
  values (
    p_question,
    v_user
  );

  return true;

end;
$function$;

revoke execute on function consult_private.toggle_me_too(p_question uuid) from public, anon, authenticated;

grant execute on function consult_private.toggle_me_too(p_question uuid) to authenticated;

CREATE OR REPLACE FUNCTION consult_private.toggle_vote(p_answer uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
begin

  if v_user is null then
    raise exception 'Please log in first';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = v_user
    and is_suspended = false
  ) then
    raise exception 'Account unavailable';
  end if;

  perform 1
  from public.answers a
  join public.questions q
    on q.id = a.question_id
  where a.id = p_answer
  and a.is_hidden is not true
  and q.is_hidden is not true
  for update of q, a;

  if not found then
    raise exception 'Answer not found';
  end if;

  delete from public.votes
  where answer_id = p_answer
  and user_id = v_user;

  if found then
    return false;
  end if;

  insert into public.votes (
    answer_id,
    user_id
  )
  values (
    p_answer,
    v_user
  );

  return true;

end;
$function$;

revoke execute on function consult_private.toggle_vote(p_answer uuid) from public, anon, authenticated;

grant execute on function consult_private.toggle_vote(p_answer uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.accept_answer(p_question uuid, p_answer uuid)
 RETURNS boolean
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  select consult_private.accept_answer(
    p_question,
    p_answer
  );
$function$;

revoke execute on function public.accept_answer(p_question uuid, p_answer uuid) from public, anon, authenticated;

grant execute on function public.accept_answer(p_question uuid, p_answer uuid) to authenticated;

grant execute on function public.accept_answer(p_question uuid, p_answer uuid) to service_role;

CREATE OR REPLACE FUNCTION public.admin_review_report(p_report_id uuid, p_status text, p_reason text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if not public.is_admin() then
    raise exception 'Administrator access required'
      using errcode = '42501';
  end if;

  if p_status is null or p_status not in (
    'reviewed', 'dismissed'
  ) then
    raise exception 'Invalid review status';
  end if;

  if length(trim(coalesce(p_reason, ''))) < 5
     or length(p_reason) > 500 then
    raise exception 'Reason must contain 5-500 characters';
  end if;

  update public.content_reports

  set
    status = p_status,
    reviewed_by = auth.uid(),
    reviewed_at = now()

  where id = p_report_id
    and status = 'pending';

  if not found then
    raise exception 'Report not found or already reviewed';
  end if;

  insert into public.admin_action_logs (
    admin_id,
    action,
    target_id,
    reason
  )
  values (
    auth.uid(),
    'report_' || p_status,
    p_report_id,
    trim(p_reason)
  );

  return true;

end;
$function$;

revoke execute on function public.admin_review_report(p_report_id uuid, p_status text, p_reason text) from public, anon, authenticated;

grant execute on function public.admin_review_report(p_report_id uuid, p_status text, p_reason text) to authenticated;

grant execute on function public.admin_review_report(p_report_id uuid, p_status text, p_reason text) to service_role;

CREATE OR REPLACE FUNCTION public.admin_set_content_visibility(p_type text, p_id uuid, p_hidden boolean, p_reason text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if not public.is_admin() then
    raise exception 'Administrator access required'
      using errcode = '42501';
  end if;

  if p_hidden is null then
    raise exception 'Invalid visibility status';
  end if;

  if length(trim(coalesce(p_reason, ''))) < 5
     or length(p_reason) > 500 then

    raise exception 'Reason must contain 5-500 characters';

  end if;

  if p_type = 'questions' then

    update public.questions
    set is_hidden = p_hidden
    where id = p_id;

  elsif p_type = 'answers' then

    update public.answers
    set is_hidden = p_hidden
    where id = p_id;

  else

    raise exception 'Invalid content type';

  end if;

  if not found then
    raise exception 'Content not found';
  end if;

  insert into public.admin_action_logs (
    admin_id,
    action,
    target_id,
    reason
  )
  values (
    auth.uid(),

    case
      when p_hidden then 'hide_'
      else 'restore_'
    end || p_type,

    p_id,
    trim(p_reason)
  );

  return true;

end;
$function$;

revoke execute on function public.admin_set_content_visibility(p_type text, p_id uuid, p_hidden boolean, p_reason text) from public, anon, authenticated;

grant execute on function public.admin_set_content_visibility(p_type text, p_id uuid, p_hidden boolean, p_reason text) to authenticated;

grant execute on function public.admin_set_content_visibility(p_type text, p_id uuid, p_hidden boolean, p_reason text) to service_role;

CREATE OR REPLACE FUNCTION public.admin_set_suspension(p_user_id uuid, p_suspended boolean, p_reason text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if not public.is_admin() then
    raise exception 'Administrator access required'
      using errcode = '42501';
  end if;

  if p_suspended is null then
    raise exception 'Invalid suspension status';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'You cannot suspend yourself';
  end if;

  if exists (
    select 1
    from public.admin_users
    where user_id = p_user_id
  ) then
    raise exception 'Administrator accounts are protected';
  end if;

  if length(trim(coalesce(p_reason, ''))) < 5
     or length(p_reason) > 500 then
    raise exception 'Reason must contain 5–500 characters';
  end if;

  update public.profiles
  set is_suspended = p_suspended
  where id = p_user_id;

  if not found then
    raise exception 'Seller not found';
  end if;

  insert into public.admin_action_logs (
    admin_id,
    action,
    target_id,
    reason
  )
  values (
    auth.uid(),
    case
      when p_suspended then 'suspend_user'
      else 'restore_user'
    end,
    p_user_id,
    trim(p_reason)
  );

  return true;

end;
$function$;

revoke execute on function public.admin_set_suspension(p_user_id uuid, p_suspended boolean, p_reason text) from public, anon, authenticated;

grant execute on function public.admin_set_suspension(p_user_id uuid, p_suspended boolean, p_reason text) to authenticated;

grant execute on function public.admin_set_suspension(p_user_id uuid, p_suspended boolean, p_reason text) to service_role;

CREATE OR REPLACE FUNCTION public.check_seller_suspension()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if exists (
    select 1
    from public.seller_cards s
    join public.profiles p
      on p.id = s.user_id
    where s.id = new.seller_id
      and p.is_suspended = true
  ) then

    raise exception 'This seller account is suspended'
      using errcode = '42501';

  end if;

  return new;

end;
$function$;

revoke execute on function public.check_seller_suspension() from public, anon, authenticated;

grant execute on function public.check_seller_suspension() to anon;

grant execute on function public.check_seller_suspension() to authenticated;

grant execute on function public.check_seller_suspension() to service_role;

CREATE OR REPLACE FUNCTION public.consume_ai_request()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  allowed boolean;
begin
  if auth.uid() is null then
    return false;
  end if;

  insert into public.ai_usage as usage (
    user_id,
    usage_date,
    requests
  )
  values (auth.uid(), current_date, 1)

  on conflict (user_id, usage_date)
  do update set requests = usage.requests + 1
  where usage.requests < 20

  returning true into allowed;

  return coalesce(allowed, false);
end;
$function$;

revoke execute on function public.consume_ai_request() from public, anon, authenticated;

grant execute on function public.consume_ai_request() to authenticated;

grant execute on function public.consume_ai_request() to service_role;

CREATE OR REPLACE FUNCTION public.find_similar_questions(p_title text, p_description text, p_platform text, p_topic text)
 RETURNS TABLE(id uuid, title text, platform text, topic text, status text, answer_count bigint, similarity_score integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if char_length(trim(coalesce(p_title, ''))) < 5 then
    raise exception 'Question title is too short';
  end if;

  if char_length(coalesce(p_title, '')) > 150
    or char_length(coalesce(p_description, '')) > 5000
  then
    raise exception 'Question is too long';
  end if;

  return query

  with ranked_questions as (

    select

      q.id,
      q.title,
      q.platform,
      q.topic,
      q.status,

      (
        extensions.similarity(
          lower(q.title),
          lower(p_title)
        ) * 0.60

        +

        extensions.similarity(
          lower(q.description),
          lower(coalesce(p_description, ''))
        ) * 0.20

        +

        case
          when q.platform = p_platform
          then 0.10
          else 0
        end

        +

        case
          when q.topic = p_topic
          then 0.10
          else 0
        end

      ) as score

    from public.questions q

    where

      extensions.similarity(
        lower(q.title),
        lower(p_title)
      ) >= 0.15

      or

      extensions.similarity(
        lower(q.description),
        lower(coalesce(p_description, ''))
      ) >= 0.20

  )

  select

    r.id,
    r.title,
    r.platform,
    r.topic,
    r.status,

    (
      select count(*)
      from public.answers a
      where a.question_id = r.id
    ) as answer_count,

    round(r.score * 100)::integer
      as similarity_score

  from ranked_questions r

  where r.score >= 0.25

  order by r.score desc, r.id

  limit 5;

end;
$function$;

revoke execute on function public.find_similar_questions(p_title text, p_description text, p_platform text, p_topic text) from public, anon, authenticated;

grant execute on function public.find_similar_questions(p_title text, p_description text, p_platform text, p_topic text) to authenticated;

grant execute on function public.find_similar_questions(p_title text, p_description text, p_platform text, p_topic text) to service_role;

CREATE OR REPLACE FUNCTION public.get_admin_content(p_type text, p_search text DEFAULT ''::text, p_hidden boolean DEFAULT NULL::boolean, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required'
      using errcode = '42501';
  end if;

  if p_type = 'questions' then

    return (
      select coalesce(jsonb_agg(
        to_jsonb(q) order by q.created_at desc
      ), '[]'::jsonb)
      from (
        select
          id,
          id as question_id,
          title,
          description as content,
          platform,
          is_hidden,
          created_at
        from public.questions
        where (
          p_hidden is null
          or is_hidden = p_hidden
        )
        and (
          title ilike '%' || coalesce(p_search, '') || '%'
          or description ilike '%' || coalesce(p_search, '') || '%'
        )
        order by created_at desc, id
        limit 50
        offset greatest(coalesce(p_offset, 0), 0)
      ) q
    );

  elsif p_type = 'answers' then

    return (
      select coalesce(jsonb_agg(
        to_jsonb(a) order by a.created_at desc
      ), '[]'::jsonb)
      from (
        select
          a.id,
          a.question_id,
          q.title,
          a.content,
          q.platform,
          a.is_hidden,
          a.created_at
        from public.answers a
        join public.questions q
          on q.id = a.question_id
        where (
          p_hidden is null
          or a.is_hidden = p_hidden
        )
        and (
          a.content ilike '%' || coalesce(p_search, '') || '%'
          or q.title ilike '%' || coalesce(p_search, '') || '%'
        )
        order by a.created_at desc, a.id
        limit 50
        offset greatest(coalesce(p_offset, 0), 0)
      ) a
    );

  else
    raise exception 'Invalid content type';
  end if;
end;
$function$;

revoke execute on function public.get_admin_content(p_type text, p_search text, p_hidden boolean, p_offset integer) from public, anon, authenticated;

grant execute on function public.get_admin_content(p_type text, p_search text, p_hidden boolean, p_offset integer) to authenticated;

grant execute on function public.get_admin_content(p_type text, p_search text, p_hidden boolean, p_offset integer) to service_role;

CREATE OR REPLACE FUNCTION public.get_admin_reports(p_status text DEFAULT 'all'::text, p_search text DEFAULT ''::text, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if not public.is_admin() then
    raise exception 'Administrator access required'
      using errcode = '42501';
  end if;

  if p_status is null or p_status not in (
    'all', 'pending', 'reviewed', 'dismissed'
  ) then
    raise exception 'Invalid report status';
  end if;

  return jsonb_build_object(

    'pending_count', (
      select count(*)
      from public.content_reports
      where status = 'pending'
    ),

    'reviewed_count', (
      select count(*)
      from public.content_reports
      where status = 'reviewed'
    ),

    'dismissed_count', (
      select count(*)
      from public.content_reports
      where status = 'dismissed'
    ),

    'reports', (
      select coalesce(
        jsonb_agg(
          to_jsonb(r)
          order by r.created_at desc, r.id
        ),
        '[]'::jsonb
      )
      from (
        select
          cr.id,

          case
            when cr.question_id is not null
            then 'question'
            else 'answer'
          end as content_type,

          coalesce(
            cr.question_id,
            a.question_id
          ) as question_id,

          cr.answer_id,

          q.title,

          case
            when cr.answer_id is not null
            then a.content
            else q.description
          end as content,

          q.platform,

          cr.reason,
          cr.details,
          cr.status,
          cr.created_at,
          cr.reviewed_at,

          (
            q.is_hidden
            or coalesce(a.is_hidden, false)
          ) as is_hidden

        from public.content_reports cr

        left join public.answers a
          on a.id = cr.answer_id

        join public.questions q
          on q.id = coalesce(
            cr.question_id,
            a.question_id
          )

        where (
          p_status = 'all'
          or cr.status = p_status
        )

        and (
          q.title ilike
            '%' || coalesce(p_search, '') || '%'

          or cr.reason ilike
            '%' || coalesce(p_search, '') || '%'

          or coalesce(cr.details, '') ilike
            '%' || coalesce(p_search, '') || '%'
        )

        order by cr.created_at desc, cr.id

        limit 51
        offset greatest(coalesce(p_offset, 0), 0)

      ) r
    )
  );

end;
$function$;

revoke execute on function public.get_admin_reports(p_status text, p_search text, p_offset integer) from public, anon, authenticated;

grant execute on function public.get_admin_reports(p_status text, p_search text, p_offset integer) to authenticated;

grant execute on function public.get_admin_reports(p_status text, p_search text, p_offset integer) to service_role;

CREATE OR REPLACE FUNCTION public.get_admin_users()
 RETURNS TABLE(id uuid, full_name text, public_name text, business_name text, platform text, category text, is_suspended boolean, created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if not public.is_admin() then
    raise exception 'Administrator access required'
      using errcode = '42501';
  end if;

  return query
  select
    p.id,
    p.full_name,
    p.public_name,
    p.business_name,
    p.platform,
    p.category,
    p.is_suspended,
    p.created_at
  from public.profiles p
  order by p.created_at desc;

end;
$function$;

revoke execute on function public.get_admin_users() from public, anon, authenticated;

grant execute on function public.get_admin_users() to authenticated;

grant execute on function public.get_admin_users() to service_role;

CREATE OR REPLACE FUNCTION public.get_library_questions(p_search text DEFAULT ''::text, p_platform text DEFAULT 'all'::text, p_topic text DEFAULT 'all'::text, p_status text DEFAULT 'all'::text, p_sort text DEFAULT 'latest'::text, p_limit integer DEFAULT 20, p_offset integer DEFAULT 0)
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
     p_status not in ('all', 'open', 'resolved')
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
        where a.question_id = q.id
      ) as answer_count,

      (
        select count(*)
        from public.votes v
        join public.answers a
          on a.id = v.answer_id
        where a.question_id = q.id
      ) as helpful_count,

      accepted.content as accepted_solution,

      accepted.created_at as solution_date

    from public.questions q

    left join public.answers accepted
      on accepted.id = q.accepted_answer_id
      and accepted.question_id = q.id
      and q.status = 'resolved'

    where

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
        or q.status = p_status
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
          where a.question_id = q.id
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

revoke execute on function public.get_library_questions(p_search text, p_platform text, p_topic text, p_status text, p_sort text, p_limit integer, p_offset integer) from public, anon, authenticated;

grant execute on function public.get_library_questions(p_search text, p_platform text, p_topic text, p_status text, p_sort text, p_limit integer, p_offset integer) to authenticated;

grant execute on function public.get_library_questions(p_search text, p_platform text, p_topic text, p_status text, p_sort text, p_limit integer, p_offset integer) to service_role;

CREATE OR REPLACE FUNCTION public.get_matched_questions(p_feed text DEFAULT 'to_answer'::text, p_limit integer DEFAULT 20)
 RETURNS TABLE(id uuid, title text, description text, platform text, category text, topic text, status text, answer_count bigint, match_score integer, match_reasons text[], created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare

  v_user_id uuid;
  v_seller_id uuid;

  v_platform text;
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
    sc.order_band

  into
    v_seller_id,
    v_platform,
    v_category,
    v_order_band

  from public.seller_cards sc

  where sc.user_id = v_user_id;

  if v_seller_id is null then
    raise exception 'Seller profile not found';
  end if;

  -- Find topics previously answered by seller

  return query

  with seller_topics as (

    select distinct q.topic

    from public.answers a

    join public.questions q
      on q.id = a.question_id

    where a.seller_id = v_seller_id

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
        when q.platform = v_platform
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
        when exists (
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
        sq.freshness_score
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
      where a.question_id = r.id
    ) as answer_count,

    r.total_score as match_score,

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

revoke execute on function public.get_matched_questions(p_feed text, p_limit integer) from public, anon, authenticated;

grant execute on function public.get_matched_questions(p_feed text, p_limit integer) to authenticated;

grant execute on function public.get_matched_questions(p_feed text, p_limit integer) to service_role;

CREATE OR REPLACE FUNCTION public.get_notifications(p_limit integer DEFAULT 30, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if auth.uid() is null then
    raise exception 'Please log in first';
  end if;

  return jsonb_build_object(

    'unread_count', (

      select count(*)

      from public.notifications n

      join public.questions q
        on q.id = n.question_id

      left join public.answers a
        on a.id = n.answer_id

      where n.user_id = auth.uid()
        and n.is_read = false
        and q.is_hidden = false
        and coalesce(a.is_hidden, false) = false

    ),

    'notifications', (

      select coalesce(
        jsonb_agg(
          to_jsonb(n)
          order by n.created_at desc, n.id
        ),
        '[]'::jsonb
      )

      from (

        select
          n.id,
          n.type,
          n.title,
          n.message,
          n.question_id,
          n.answer_id,
          n.is_read,
          n.created_at

        from public.notifications n

        join public.questions q
          on q.id = n.question_id

        left join public.answers a
          on a.id = n.answer_id

        where n.user_id = auth.uid()
          and q.is_hidden = false
          and coalesce(a.is_hidden, false) = false

        order by n.created_at desc, n.id

        limit least(
          greatest(coalesce(p_limit, 30), 1),
          100
        )

        offset greatest(
          coalesce(p_offset, 0),
          0
        )

      ) n

    )

  );

end;
$function$;

revoke execute on function public.get_notifications(p_limit integer, p_offset integer) from public, anon, authenticated;

grant execute on function public.get_notifications(p_limit integer, p_offset integer) to authenticated;

grant execute on function public.get_notifications(p_limit integer, p_offset integer) to service_role;

CREATE OR REPLACE FUNCTION public.get_questions()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$

select coalesce(
  jsonb_agg(to_jsonb(q) order by q.created_at desc),
  '[]'::jsonb
)
from (
  select
    questions.id,
    questions.title,
    questions.description,
    questions.platform,
    questions.category,
    questions.topic,
    questions.status,
    questions.created_at,
    questions.identity_mode,

    case
      when questions.identity_mode = 'public'
      then coalesce(
        nullif(profiles.public_name, ''),
        'Seller'
      )
      else coalesce(
        nullif(profiles.anonymous_name, ''),
        'Anonymous Seller'
      )
    end as display_name,

    (
      select count(*)
      from public.answers a
      where a.question_id = questions.id
    ) as answer_count,

    (
      select count(*)
      from public.me_too m
      where m.question_id = questions.id
    ) as me_too_count

  from public.questions
  join public.seller_cards
    on seller_cards.id = questions.seller_id
  join public.profiles
    on profiles.id = seller_cards.user_id

  where auth.uid() is not null

  order by questions.created_at desc
  limit 100
) q;

$function$;

revoke execute on function public.get_questions() from public, anon, authenticated;

grant execute on function public.get_questions() to authenticated;

grant execute on function public.get_questions() to service_role;

CREATE OR REPLACE FUNCTION public.get_thread(p_question uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$

  select consult_private.get_thread(p_question);

$function$;

revoke execute on function public.get_thread(p_question uuid) from public, anon, authenticated;

grant execute on function public.get_thread(p_question uuid) to authenticated;

grant execute on function public.get_thread(p_question uuid) to service_role;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1
    from public.admin_users a
    where a.user_id = auth.uid()
  );
$function$;

revoke execute on function public.is_admin() from public, anon, authenticated;

grant execute on function public.is_admin() to authenticated;

grant execute on function public.is_admin() to service_role;

CREATE OR REPLACE FUNCTION public.mark_all_notifications_read()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if auth.uid() is null then
    raise exception 'Please log in first';
  end if;

  update public.notifications

  set is_read = true

  where user_id = auth.uid()
    and is_read = false;

  return true;

end;
$function$;

revoke execute on function public.mark_all_notifications_read() from public, anon, authenticated;

grant execute on function public.mark_all_notifications_read() to authenticated;

grant execute on function public.mark_all_notifications_read() to service_role;

CREATE OR REPLACE FUNCTION public.mark_notification_read(p_notification_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if auth.uid() is null then
    raise exception 'Please log in first';
  end if;

  update public.notifications

  set is_read = true

  where id = p_notification_id
    and user_id = auth.uid();

  return found;

end;
$function$;

revoke execute on function public.mark_notification_read(p_notification_id uuid) from public, anon, authenticated;

grant execute on function public.mark_notification_read(p_notification_id uuid) to authenticated;

grant execute on function public.mark_notification_read(p_notification_id uuid) to service_role;

CREATE OR REPLACE FUNCTION public.notify_accepted_answer()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_answerer uuid;
  v_owner uuid;
begin

  if new.accepted_answer_id is null
     or new.status <> 'resolved'
     or new.is_hidden = true then

    return new;

  end if;

  if new.accepted_answer_id
     is not distinct from old.accepted_answer_id
     and old.status = 'resolved' then

    return new;

  end if;

  select s.user_id
  into v_answerer

  from public.answers a

  join public.seller_cards s
    on s.id = a.seller_id

  where a.id = new.accepted_answer_id
    and a.question_id = new.id
    and a.is_hidden = false;

  select user_id
  into v_owner

  from public.seller_cards

  where id = new.seller_id;

  if v_answerer is not null
     and v_answerer <> v_owner then

    insert into public.notifications (
      user_id,
      type,
      title,
      message,
      question_id,
      answer_id
    )
    values (
      v_answerer,
      'accepted_answer',
      'Your answer was accepted',
      'Your answer was selected as the solution.',
      new.id,
      new.accepted_answer_id
    );

  end if;

  return new;

end;
$function$;

revoke execute on function public.notify_accepted_answer() from public, anon, authenticated;

grant execute on function public.notify_accepted_answer() to service_role;

CREATE OR REPLACE FUNCTION public.notify_helpful_vote()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_owner uuid;
  v_question uuid;
begin

  select
    s.user_id,
    a.question_id

  into
    v_owner,
    v_question

  from public.answers a

  join public.seller_cards s
    on s.id = a.seller_id

  join public.questions q
    on q.id = a.question_id

  where a.id = new.answer_id
    and a.is_hidden = false
    and q.is_hidden = false;

  if v_owner is not null
     and v_owner <> new.user_id then

    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(
        v_owner::text || ':' || new.answer_id::text,
        0
      )
    );

    if not exists (
      select 1
      from public.notifications

      where user_id = v_owner
        and answer_id = new.answer_id
        and type = 'helpful_vote'
        and created_at >
          now() - interval '1 hour'
    ) then

      insert into public.notifications (
        user_id,
        type,
        title,
        message,
        question_id,
        answer_id
      )
      values (
        v_owner,
        'helpful_vote',
        'Your answer was helpful',
        'A seller found your answer useful.',
        v_question,
        new.answer_id
      );

    end if;

  end if;

  return new;

end;
$function$;

revoke execute on function public.notify_helpful_vote() from public, anon, authenticated;

grant execute on function public.notify_helpful_vote() to service_role;

CREATE OR REPLACE FUNCTION public.notify_new_answer()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_owner uuid;
  v_answerer uuid;
  v_hidden boolean;
begin

  select s.user_id, q.is_hidden
  into v_owner, v_hidden

  from public.questions q

  join public.seller_cards s
    on s.id = q.seller_id

  where q.id = new.question_id;

  select user_id
  into v_answerer
  from public.seller_cards
  where id = new.seller_id;

  if v_owner is not null
     and v_owner <> v_answerer
     and v_hidden = false
     and new.is_hidden = false then

    insert into public.notifications (
      user_id,
      type,
      title,
      message,
      question_id,
      answer_id
    )
    values (
      v_owner,
      'new_answer',
      'New answer to your question',
      'A seller has answered your discussion.',
      new.question_id,
      new.id
    );

  end if;

  return new;

end;
$function$;

revoke execute on function public.notify_new_answer() from public, anon, authenticated;

grant execute on function public.notify_new_answer() to service_role;

CREATE OR REPLACE FUNCTION public.post_answer(p_question uuid, p_content text, p_identity text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_seller uuid;
  v_answer uuid;
begin

  if auth.uid() is null then
    raise exception 'Please login first';
  end if;

  if p_content is null
     or length(trim(p_content)) not between 3 and 5000
  then
    raise exception 'Invalid answer';
  end if;

  if p_identity is null
     or p_identity not in ('public', 'anonymous') then
    raise exception 'Invalid identity';
  end if;

  select id into v_seller
  from public.seller_cards
  where user_id = auth.uid();

  if v_seller is null then
    raise exception 'Complete your profile first';
  end if;

  perform 1
  from public.questions
  where id = p_question and status = 'open'
  for update;

  if not found then
    raise exception 'Question is closed or unavailable';
  end if;

  insert into public.answers (
    question_id,
    seller_id,
    content,
    identity_mode
  )
  values (
    p_question,
    v_seller,
    trim(p_content),
    p_identity
  )
  returning id into v_answer;

  return v_answer;

end;
$function$;

revoke execute on function public.post_answer(p_question uuid, p_content text, p_identity text) from public, anon, authenticated;

grant execute on function public.post_answer(p_question uuid, p_content text, p_identity text) to authenticated;

grant execute on function public.post_answer(p_question uuid, p_content text, p_identity text) to service_role;

CREATE OR REPLACE FUNCTION public.post_question(p_title text, p_description text, p_platform text, p_topic text, p_identity text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_seller uuid;
  v_category text;
  v_question uuid;
begin

  if auth.uid() is null then
    raise exception 'Please login first';
  end if;

  if p_title is null
     or length(trim(p_title)) not between 5 and 150
     or p_description is null
     or length(trim(p_description)) not between 10 and 5000
  then
    raise exception 'Invalid question';
  end if;

  if p_identity is null
     or p_identity not in ('public', 'anonymous') then
    raise exception 'Invalid identity';
  end if;

  select id, category
  into v_seller, v_category
  from public.seller_cards
  where user_id = auth.uid();

  if v_seller is null then
    raise exception 'Complete your seller profile first';
  end if;

  insert into public.questions (
    seller_id,
    title,
    description,
    platform,
    category,
    topic,
    identity_mode
  )
  values (
    v_seller,
    trim(p_title),
    trim(p_description),
    p_platform,
    v_category,
    p_topic,
    p_identity
  )
  returning id into v_question;

  return v_question;

end;
$function$;

revoke execute on function public.post_question(p_title text, p_description text, p_platform text, p_topic text, p_identity text) from public, anon, authenticated;

grant execute on function public.post_question(p_title text, p_description text, p_platform text, p_topic text, p_identity text) to authenticated;

grant execute on function public.post_question(p_title text, p_description text, p_platform text, p_topic text, p_identity text) to service_role;

CREATE OR REPLACE FUNCTION public.protect_content_visibility()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if not public.is_admin() then

    if tg_op = 'INSERT' then

      if new.is_hidden then
        raise exception 'Invalid visibility status';
      end if;

    elsif new.is_hidden
      is distinct from old.is_hidden then

      raise exception 'Administrator access required';

    end if;

  end if;

  return new;

end;
$function$;

revoke execute on function public.protect_content_visibility() from public, anon, authenticated;

grant execute on function public.protect_content_visibility() to anon;

grant execute on function public.protect_content_visibility() to authenticated;

grant execute on function public.protect_content_visibility() to service_role;

CREATE OR REPLACE FUNCTION public.protect_suspension()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_admin() then

    if tg_op = 'INSERT' then
      if new.is_suspended then
        raise exception 'Invalid suspension status';
      end if;

    elsif new.is_suspended
      is distinct from old.is_suspended then

      raise exception 'Administrator access required';

    end if;

  end if;

  return new;
end;
$function$;

revoke execute on function public.protect_suspension() from public, anon, authenticated;

grant execute on function public.protect_suspension() to anon;

grant execute on function public.protect_suspension() to authenticated;

grant execute on function public.protect_suspension() to service_role;

CREATE OR REPLACE FUNCTION public.report_content(p_type text, p_id uuid, p_reason text, p_details text DEFAULT ''::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  if auth.uid() is null then
    raise exception 'Please log in first';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = auth.uid()
    and is_suspended = false
  ) then
    raise exception 'Account cannot submit reports';
  end if;

  if p_reason is null or p_reason not in (
    'Spam',
    'Harassment',
    'Misleading Information',
    'Personal Information',
    'Inappropriate Content',
    'Other'
  ) then
    raise exception 'Invalid report reason';
  end if;

  if length(coalesce(p_details, '')) > 1000 then
    raise exception 'Report details are too long';
  end if;

  if p_type = 'question' then

    if not exists (
      select 1 from public.questions
      where id = p_id and is_hidden = false
    ) then
      raise exception 'Question unavailable';
    end if;

    insert into public.content_reports (
      reporter_id, question_id, reason, details
    )
    values (
      auth.uid(), p_id, p_reason, trim(p_details)
    );

  elsif p_type = 'answer' then

    if not exists (
      select 1
      from public.answers a
      join public.questions q on q.id = a.question_id
      where a.id = p_id
      and a.is_hidden = false
      and q.is_hidden = false
    ) then
      raise exception 'Answer unavailable';
    end if;

    insert into public.content_reports (
      reporter_id, answer_id, reason, details
    )
    values (
      auth.uid(), p_id, p_reason, trim(p_details)
    );

  else
    raise exception 'Invalid content type';
  end if;

  return true;

exception
  when unique_violation then
    raise exception 'You have already reported this content';

end;
$function$;

revoke execute on function public.report_content(p_type text, p_id uuid, p_reason text, p_details text) from public, anon, authenticated;

grant execute on function public.report_content(p_type text, p_id uuid, p_reason text, p_details text) to authenticated;

grant execute on function public.report_content(p_type text, p_id uuid, p_reason text, p_details text) to service_role;

CREATE OR REPLACE FUNCTION public.sync_seller_card()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin

  insert into public.seller_cards (
    user_id,
    platform,
    category,
    order_band
  )
  values (
    new.id,
    new.platform,
    new.category,
    new.monthly_orders
  )

  on conflict (user_id)
  do update set
    platform = excluded.platform,
    category = excluded.category,
    order_band = excluded.order_band;

  return new;

end;
$function$;

revoke execute on function public.sync_seller_card() from public, anon, authenticated;

grant execute on function public.sync_seller_card() to anon;

grant execute on function public.sync_seller_card() to authenticated;

grant execute on function public.sync_seller_card() to service_role;

CREATE OR REPLACE FUNCTION public.toggle_me_too(p_question uuid)
 RETURNS boolean
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  select consult_private.toggle_me_too(p_question);
$function$;

revoke execute on function public.toggle_me_too(p_question uuid) from public, anon, authenticated;

grant execute on function public.toggle_me_too(p_question uuid) to authenticated;

grant execute on function public.toggle_me_too(p_question uuid) to service_role;

CREATE OR REPLACE FUNCTION public.toggle_vote(p_answer uuid)
 RETURNS boolean
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  select consult_private.toggle_vote(p_answer);
$function$;

revoke execute on function public.toggle_vote(p_answer uuid) from public, anon, authenticated;

grant execute on function public.toggle_vote(p_answer uuid) to authenticated;

grant execute on function public.toggle_vote(p_answer uuid) to service_role;

CREATE TRIGGER sync_profile_seller_card AFTER INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION sync_seller_card();

CREATE TRIGGER protect_suspension_trigger BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION protect_suspension();

CREATE TRIGGER check_question_suspension BEFORE INSERT ON public.questions FOR EACH ROW EXECUTE FUNCTION check_seller_suspension();

CREATE TRIGGER check_answer_suspension BEFORE INSERT ON public.answers FOR EACH ROW EXECUTE FUNCTION check_seller_suspension();

CREATE TRIGGER protect_question_visibility BEFORE INSERT OR UPDATE ON public.questions FOR EACH ROW EXECUTE FUNCTION protect_content_visibility();

CREATE TRIGGER protect_answer_visibility BEFORE INSERT OR UPDATE ON public.answers FOR EACH ROW EXECUTE FUNCTION protect_content_visibility();

CREATE TRIGGER notify_new_answer_trigger AFTER INSERT ON public.answers FOR EACH ROW EXECUTE FUNCTION notify_new_answer();

CREATE TRIGGER notify_accepted_answer_trigger AFTER UPDATE OF accepted_answer_id, status ON public.questions FOR EACH ROW EXECUTE FUNCTION notify_accepted_answer();

CREATE TRIGGER notify_helpful_vote_trigger AFTER INSERT ON public.votes FOR EACH ROW EXECUTE FUNCTION notify_helpful_vote();

create policy "Users can update own profile" on "public"."profiles" as PERMISSIVE for UPDATE to authenticated using ((auth.uid() = id)) with check ((auth.uid() = id));

create policy "Users can insert own profile" on "public"."profiles" as PERMISSIVE for INSERT to authenticated with check ((auth.uid() = id));

create policy "Users can read own profile" on "public"."profiles" as PERMISSIVE for SELECT to authenticated using ((auth.uid() = id));

grant usage on schema consult_private to authenticated;

grant select,insert,update on public.profiles to authenticated;

reset search_path;

reset check_function_bodies;
