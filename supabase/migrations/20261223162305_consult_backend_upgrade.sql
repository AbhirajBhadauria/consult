-- Consult backend upgrade; additive, preserves existing business data.
-- All private business information stays behind owner-only policies or reviewed RPCs.
alter table public.profiles add column if not exists platforms text[] not null default '{}';
alter table public.profiles add column if not exists expertise text[] not null default '{}';
alter table public.profiles add column if not exists experience_band text;
alter table public.profiles add column if not exists business_region text;
alter table public.seller_cards add column if not exists platforms text[] not null default '{}';
alter table public.seller_cards add column if not exists experience_band text;
alter table public.questions add column if not exists privacy_mode text not null default 'masked' check (privacy_mode in ('open','masked','very_masked'));
alter table public.questions add column if not exists privacy_reviewed_at timestamptz;
alter table public.questions add column if not exists public_library_opt_in boolean not null default false;
alter table public.answers add column if not exists public_library_opt_in boolean not null default false;
alter table public.answers add column if not exists owner_helpful boolean not null default false;

create table if not exists consult_private.question_reviews (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null, description text not null, platform text not null, topic text not null,
 identity_mode text not null check(identity_mode in ('anonymous','public')),
 privacy_mode text not null check(privacy_mode in ('open','masked','very_masked')),
 created_at timestamptz not null default now(), expires_at timestamptz not null default (now()+interval '30 minutes'),
 published_question_id uuid references public.questions(id) on delete set null
);
create table if not exists consult_private.verification_requests (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 object_path text not null unique, status text not null default 'pending' check(status in ('pending','approved','rejected')),
 submitted_at timestamptz not null default now(), reviewed_at timestamptz, reviewed_by uuid references auth.users(id), review_note text
);
create unique index if not exists verification_one_pending on consult_private.verification_requests(user_id) where status='pending';
create table if not exists consult_private.outcomes (
 question_id uuid primary key references public.questions(id) on delete cascade,
 answer_id uuid not null references public.answers(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 due_at timestamptz not null, notified_at timestamptz,
 result text check (result in ('worked','partly_worked','did_not_work')),
 notes text check (length(notes)<=1000), responded_at timestamptz
);
create table if not exists consult_private.whatsapp_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 number text not null check(number ~ '^\+[1-9][0-9]{7,14}$'),
 opted_in boolean not null default false, updated_at timestamptz not null default now()
);
create table if not exists consult_private.whatsapp_outbox (
 id uuid primary key default gen_random_uuid(), notification_id uuid not null unique references public.notifications(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 type text not null, attempts integer not null default 0, available_at timestamptz not null default now(),
 leased_at timestamptz, delivered_at timestamptz, last_error text
);
alter table consult_private.question_reviews enable row level security;
alter table consult_private.verification_requests enable row level security;
alter table consult_private.outcomes enable row level security;
alter table consult_private.whatsapp_preferences enable row level security;
alter table consult_private.whatsapp_outbox enable row level security;
revoke all on all tables in schema consult_private from public,anon,authenticated;
create index if not exists question_reviews_user_expiry on consult_private.question_reviews(user_id,expires_at);
create index if not exists outcomes_due on consult_private.outcomes(due_at) where responded_at is null;
create index if not exists consult_questions_visible on public.questions(created_at desc) where not is_hidden;
create index if not exists consult_answers_visible on public.answers(question_id,created_at) where not is_hidden;

-- Keep existing private profile owner policies, forbid direct business-table access.
revoke all on public.seller_cards,public.questions,public.answers,public.votes,public.me_too,public.ai_usage,
 public.admin_users,public.admin_action_logs,public.content_reports,public.notifications from anon,authenticated;
grant select,insert,update on public.profiles to authenticated;

-- Redact common structured identifiers, plus names in the current private profile.
-- AI adds contextual masking; regex is defence in depth, not a proof of anonymity.
create or replace function consult_private.redact(p_text text,p_user uuid,p_mode text default 'masked')
returns text language plpgsql stable security definer set search_path='' as $$
declare result text:=coalesce(p_text,''); ident text;
begin
 result:=regexp_replace(result,$re$[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$re$,'[email removed]','gi');
 result:=regexp_replace(result,$re$(\+91[ -]?)?[6-9][0-9]{4}[ -]?[0-9]{5}$re$,'[phone removed]','g');
 result:=regexp_replace(result,$re$\m[2-9][0-9]{3}[ -]?[0-9]{4}[ -]?[0-9]{4}\M$re$,'[ID removed]','g');
 result:=regexp_replace(result,$re$\m[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]\M$re$,'[GSTIN removed]','gi');
 result:=regexp_replace(result,$re$\m[A-Z]{5}[0-9]{4}[A-Z]\M$re$,'[PAN removed]','gi');
 result:=regexp_replace(result,$re$\m[A-Z0-9._-]+@[A-Z0-9_-]+\M$re$,'[payment ID removed]','gi');
 result:=regexp_replace(result,$re$\m(order[ ]*(id|number|no\.?)[ ]*[:#-]?[ ]*[A-Z0-9-]{5,})$re$,'[order ID removed]','gi');
 result:=regexp_replace(result,$re$\m(account[ ]*(number|no\.?)[ ]*[:#-]?[ ]*[0-9 -]{6,})$re$,'[account ID removed]','gi');
 result:=regexp_replace(result,$re$https?://[^[:space:]]+$re$,'[link removed]','gi');
 for ident in select x from public.profiles p cross join lateral unnest(array[p.full_name,p.business_name,case when p_mode<>'open' then p.city end]) x where p.id=p_user and length(trim(x))>=3 loop
   -- Escape regex metacharacters in the user's stored private fields before matching.
   result:=regexp_replace(result,regexp_replace(trim(ident),$re$([\\.\^\$|()\[\]{}*+?])$re$,$re$\\\1$re$,'g'),'[private detail]','gi');
 end loop;
 return trim(result);
end $$;
revoke execute on function consult_private.redact(text,uuid,text) from public,anon,authenticated;

create or replace function consult_private.order_band(p_value text) returns text language plpgsql immutable set search_path='' as $$
declare n numeric; v text:=trim(coalesce(p_value,''));
begin
 if v in ('0–100','100–500','500–1k','1k–5k','5k+','Not shared') then return v; end if;
 if v ~ '^[0-9]{1,9}$' then
 n:=v::numeric; return case when n<100 then '0–100' when n<500 then '100–500' when n<1000 then '500–1k' when n<5000 then '1k–5k' else '5k+' end;
 end if;
 return 'Not shared';
end $$;
revoke execute on function consult_private.order_band(text) from public,anon,authenticated;
create or replace function public.sync_seller_card() returns trigger language plpgsql security definer set search_path='' as $$
declare v_platforms text[];
begin
 v_platforms:=array(select distinct x from unnest(array_prepend(new.platform,new.platforms)) x where x in ('Meesho','Amazon','Flipkart','Shopify','Other','Myntra','Instagram','Own Website'));
 insert into public.seller_cards(user_id,platform,platforms,category,order_band,region,experience_band)
 values(new.id,new.platform,v_platforms,left(new.category,80),consult_private.order_band(new.monthly_orders),
 case when new.business_region in ('North India','South India','East India','West India','Central India','North East India') then new.business_region end,
 case when new.experience_band in ('Just getting started','Less than 1 year','1-3 years','More than 3 years') then new.experience_band end)
 on conflict(user_id) do update set platform=excluded.platform,platforms=excluded.platforms,category=excluded.category,order_band=excluded.order_band,region=excluded.region,experience_band=excluded.experience_band;
 return new;
end $$;
-- Backfill existing cards using the current private profile, without publishing exact data.
update public.profiles set platform=platform where id in (select user_id from public.seller_cards);

create or replace function public.save_seller_profile(p_full_name text,p_platforms text[],p_category text,p_experience text,p_default_identity text default 'anonymous',p_business_name text default null,p_region text default null,p_monthly_orders text default null,p_expertise text[] default '{}',p_city text default null,p_team_size text default null,p_shipping_method text default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from auth.users where id=u and email_confirmed_at is not null) then raise exception 'Verify email first'; end if;
 if exists(select 1 from public.profiles where id=u and is_suspended) then raise exception 'Account unavailable'; end if;
 if length(trim(coalesce(p_full_name,''))) not between 2 and 100 or length(trim(coalesce(p_category,''))) not between 2 and 80 then raise exception 'Invalid profile'; end if;
 if coalesce(cardinality(p_platforms),0) not between 1 and 8 or exists(select 1 from unnest(p_platforms) x where x is null or x not in ('Meesho','Amazon','Flipkart','Shopify','Other','Myntra','Instagram','Own Website')) then raise exception 'Invalid marketplaces'; end if;
 if p_experience is null or p_experience not in ('Just getting started','Less than 1 year','1-3 years','More than 3 years') then raise exception 'Invalid experience'; end if;
 if p_default_identity is null or p_default_identity not in ('anonymous','public') then raise exception 'Invalid identity'; end if;
 if coalesce(cardinality(p_expertise),0)>10 or exists(select 1 from unnest(p_expertise) x where x is null or length(x)>80) then raise exception 'Invalid expertise'; end if;
 if p_region is not null and p_region not in ('North India','South India','East India','West India','Central India','North East India') then raise exception 'Invalid region'; end if;
 insert into public.profiles(id,full_name,platform,platforms,category,experience_band,default_identity,business_name,business_region,monthly_orders,expertise,city,team_size,shipping_method,public_name,anonymous_name)
 values(u,trim(p_full_name),p_platforms[1],p_platforms,trim(p_category),p_experience,p_default_identity,left(p_business_name,120),p_region,left(p_monthly_orders,30),coalesce(p_expertise,'{}'),left(p_city,100),left(p_team_size,30),left(p_shipping_method,80),'Seller','Anonymous Seller')
 on conflict(id) do update set full_name=excluded.full_name,platform=excluded.platform,platforms=excluded.platforms,category=excluded.category,experience_band=excluded.experience_band,default_identity=excluded.default_identity,
 business_name=coalesce(excluded.business_name,public.profiles.business_name),business_region=coalesce(excluded.business_region,public.profiles.business_region),monthly_orders=coalesce(excluded.monthly_orders,public.profiles.monthly_orders),expertise=excluded.expertise,
 city=coalesce(excluded.city,public.profiles.city),team_size=coalesce(excluded.team_size,public.profiles.team_size),shipping_method=coalesce(excluded.shipping_method,public.profiles.shipping_method);
 return true;
end $$;

create or replace function public.sanitize_my_text(p_text text,p_mode text default 'masked') returns text language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and not is_suspended) then raise exception 'Account unavailable'; end if;
 if length(coalesce(p_text,''))>10000 or p_mode not in ('open','masked','very_masked') then raise exception 'Invalid text'; end if;
 return consult_private.redact(p_text,auth.uid(),p_mode);
end $$;
create or replace function public.prepare_question_review(p_title text,p_description text,p_platform text,p_topic text,p_identity text default 'anonymous',p_privacy text default 'masked')
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); t text; d text; r consult_private.question_reviews%rowtype;
begin
 if u is null or not exists(select 1 from public.profiles where id=u and not is_suspended) then raise exception 'Complete your seller profile first'; end if;
 if p_privacy is null or p_privacy not in ('open','masked','very_masked') or p_identity is null or p_identity not in ('anonymous','public') then raise exception 'Invalid privacy selection'; end if;
 if p_platform is null or p_platform not in ('Meesho','Amazon','Flipkart','Shopify','Other','Myntra','Instagram','Own Website') then raise exception 'Invalid platform'; end if;
 if p_topic is null or p_topic not in ('Shipping','Returns and RTO','Payments','GST and Tax','Product Listing','Marketing','Account Issues','Other') then raise exception 'Invalid topic'; end if;
 if length(coalesce(p_title,'')) not between 5 and 150 or length(coalesce(p_description,'')) not between 10 and 5000 then raise exception 'Invalid question'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text||':review',0));
 if (select count(*) from consult_private.question_reviews where user_id=u and created_at>now()-interval '1 hour')>=60 then raise exception 'Too many review attempts'; end if;
 t:=consult_private.redact(p_title,u,p_privacy); d:=consult_private.redact(p_description,u,p_privacy);
 if p_privacy='very_masked' then
   t:=regexp_replace(t,$rx$[₹][ ]*[0-9,.]+([ ]*(lakh|crore|k))?$rx$,'[revenue hidden]','gi');
   d:=regexp_replace(d,$rx$[₹][ ]*[0-9,.]+([ ]*(lakh|crore|k))?$rx$,'[revenue hidden]','gi');
   t:=regexp_replace(t,$rx$[0-9,]+[ ]+orders\M$rx$,'[order volume hidden]','gi');
   d:=regexp_replace(d,$rx$[0-9,]+[ ]+orders\M$rx$,'[order volume hidden]','gi');
 elsif p_privacy='masked' then
   t:=regexp_replace(t,$rx$[₹][ ]*[0-9,]+\.[0-9]+([ ]*(lakh|crore|k))?$rx$,'[approximate revenue]','gi');
   d:=regexp_replace(d,$rx$[₹][ ]*[0-9,]+\.[0-9]+([ ]*(lakh|crore|k))?$rx$,'[approximate revenue]','gi');
 end if;
 if length(t) not between 5 and 150 or length(d) not between 10 and 5000 then raise exception 'Review and edit the question length'; end if;
 insert into consult_private.question_reviews(user_id,title,description,platform,topic,identity_mode,privacy_mode)
 values(u,t,d,p_platform,p_topic,p_identity,p_privacy) returning * into r;
 return jsonb_build_object('review_id',r.id,'title',r.title,'description',r.description,'platform',r.platform,'topic',r.topic,'mode',r.privacy_mode,'expires_at',r.expires_at);
end $$;
create or replace function public.publish_reviewed_question(p_review_id uuid,p_approved boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r consult_private.question_reviews%rowtype; s public.seller_cards%rowtype; q uuid;
begin
 if u is null or p_approved is distinct from true then raise exception 'Explicit approval required'; end if;
 select * into r from consult_private.question_reviews where id=p_review_id and user_id=u for update;
 if not found then raise exception 'Review not found'; end if;
 if r.published_question_id is not null then return r.published_question_id; end if;
 if r.expires_at<=now() then raise exception 'Preview expired; review again'; end if;
 select sc.* into s from public.seller_cards sc join public.profiles p on p.id=sc.user_id where sc.user_id=u and not p.is_suspended;
 if not found then raise exception 'Account unavailable'; end if;
 -- Re-check private profile changes; never publish content different from the approved preview.
 if consult_private.redact(r.title,u,r.privacy_mode)<>r.title or consult_private.redact(r.description,u,r.privacy_mode)<>r.description then raise exception 'Privacy details changed; review again'; end if;
 insert into public.questions(seller_id,title,description,platform,category,topic,identity_mode,privacy_mode,privacy_reviewed_at)
 values(s.id,r.title,r.description,r.platform,s.category,r.topic,r.identity_mode,r.privacy_mode,now()) returning id into q;
 update consult_private.question_reviews set published_question_id=q where id=r.id;
 return q;
end $$;
-- The old unreviewed RPC cannot be allowed alongside the new review workflow.
revoke execute on function public.post_question(text,text,text,text,text) from public,anon,authenticated;

-- New answer path checks visibility, protects private identifiers, and avoids duplicate answers by same seller.
create or replace function public.post_answer(p_question uuid,p_content text,p_identity text) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); s uuid; a uuid; c text;
begin
 if u is null or p_identity is null or p_identity not in ('public','anonymous') then raise exception 'Authentication and identity required'; end if;
 if length(trim(coalesce(p_content,''))) not between 3 and 5000 then raise exception 'Invalid answer'; end if;
 select sc.id into s from public.seller_cards sc join public.profiles p on p.id=sc.user_id where p.id=u and not p.is_suspended;
 if s is null then raise exception 'Complete your profile first'; end if;
 perform 1 from public.questions where id=p_question and status='open' and not is_hidden and seller_id<>s for update;
 if not found then raise exception 'Question is closed or unavailable'; end if;
 if exists(select 1 from public.answers where question_id=p_question and seller_id=s and not is_hidden) then raise exception 'You already answered this question'; end if;
 c:=consult_private.redact(p_content,u,'masked');
 if length(c) not between 3 and 5000 then raise exception 'Invalid masked answer'; end if;
 insert into public.answers(question_id,seller_id,content,identity_mode) values(p_question,s,c,p_identity) returning id into a;
 return a;
end $$;
create or replace function public.set_owner_helpful(p_answer uuid,p_helpful boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_helpful is null then raise exception 'Invalid request'; end if;
 update public.answers a set owner_helpful=p_helpful from public.questions q,public.seller_cards sc,public.profiles p
 where a.id=p_answer and q.id=a.question_id and q.seller_id=sc.id and sc.user_id=auth.uid() and p.id=sc.user_id and not p.is_suspended and not q.is_hidden and not a.is_hidden;
 if not found then raise exception 'Only the question owner may mark this answer helpful'; end if;
 return true;
end $$;

create or replace function consult_private.seller_card_json(p_seller uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('platforms',s.platforms,'platform',s.platform,'category',s.category,'order_band',s.order_band,'region',s.region,'experience',s.experience_band,'verified',coalesce(s.verified,false),
 'reputation',jsonb_build_object('helpful_votes',(select count(*) from public.votes v join public.answers a on a.id=v.answer_id join public.questions q on q.id=a.question_id where a.seller_id=s.id and not a.is_hidden and not q.is_hidden and v.user_id<>s.user_id),
 'accepted_answers',(select count(*) from public.questions q join public.answers a on a.id=q.accepted_answer_id where a.seller_id=s.id and not q.is_hidden and not a.is_hidden),
 'successful_outcomes',(select count(*) from consult_private.outcomes o join public.answers a on a.id=o.answer_id join public.questions q on q.id=o.question_id where a.seller_id=s.id and o.result='worked' and not q.is_hidden and not a.is_hidden)))
 from public.seller_cards s where s.id=p_seller;
$$;
revoke execute on function consult_private.seller_card_json(uuid) from public,anon,authenticated;
create or replace function public.get_my_seller_card() returns jsonb language sql stable security definer set search_path='' as $$
 select consult_private.seller_card_json(s.id) from public.seller_cards s where s.user_id=auth.uid();
$$;

-- Outcome reminders are durable and idempotent.
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check check(type in ('new_answer','accepted_answer','helpful_vote','matched_question','outcome_reminder'));
create or replace function consult_private.record_outcome_due() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='resolved' and new.accepted_answer_id is not null and new.resolved_at is not null then
 insert into consult_private.outcomes(question_id,answer_id,user_id,due_at)
 select new.id,new.accepted_answer_id,s.user_id,new.resolved_at+interval '30 days' from public.seller_cards s where s.id=new.seller_id
 on conflict(question_id) do nothing;
 end if;
 return new;
end $$;
revoke execute on function consult_private.record_outcome_due() from public,anon,authenticated;
drop trigger if exists consult_record_outcome on public.questions;
create trigger consult_record_outcome after update of status,accepted_answer_id on public.questions for each row execute function consult_private.record_outcome_due();
insert into consult_private.outcomes(question_id,answer_id,user_id,due_at)
select q.id,q.accepted_answer_id,s.user_id,q.resolved_at+interval '30 days' from public.questions q join public.seller_cards s on s.id=q.seller_id where q.status='resolved' and q.accepted_answer_id is not null and q.resolved_at is not null
on conflict(question_id) do nothing;
create or replace function consult_private.enqueue_due_outcomes() returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 with due as (update consult_private.outcomes o set notified_at=now() from public.questions q,public.answers a where o.question_id=q.id and a.id=o.answer_id and not q.is_hidden and not a.is_hidden and o.due_at<=now() and o.notified_at is null and o.responded_at is null returning o.user_id,o.question_id,o.answer_id)
 insert into public.notifications(user_id,type,title,message,question_id,answer_id)
 select user_id,'outcome_reminder','Did the advice work?','Share your 30-day business outcome.',question_id,answer_id from due;
 get diagnostics n=row_count; return n;
end $$;
revoke execute on function consult_private.enqueue_due_outcomes() from public,anon,authenticated;
create or replace function public.get_my_outcomes() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('question_id',o.question_id,'answer_id',o.answer_id,'due_at',o.due_at,'result',o.result,'notes',o.notes,'responded_at',o.responded_at,'title',q.title,'ready',o.due_at<=now()) order by o.due_at),'[]'::jsonb)
 from consult_private.outcomes o join public.questions q on q.id=o.question_id join public.answers a on a.id=o.answer_id where o.user_id=auth.uid() and not q.is_hidden and not a.is_hidden;
$$;
create or replace function public.submit_outcome(p_question uuid,p_result text,p_notes text default null) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_result is null or p_result not in ('worked','partly_worked','did_not_work') or length(coalesce(p_notes,''))>1000 then raise exception 'Invalid outcome'; end if;
 update consult_private.outcomes o set result=p_result,notes=consult_private.redact(p_notes,auth.uid(),'masked'),responded_at=now()
 from public.questions q, public.answers a,public.profiles p
 where o.question_id=p_question and o.user_id=auth.uid() and o.due_at<=now() and o.responded_at is null and q.id=o.question_id and a.id=o.answer_id and not q.is_hidden and not a.is_hidden and p.id=auth.uid() and not p.is_suspended;
 if not found then raise exception 'Outcome unavailable or already submitted'; end if;
 return true;
end $$;

create or replace function public.get_admin_dashboard() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 return jsonb_build_object('total_sellers',(select count(*) from public.seller_cards),'total_questions',(select count(*) from public.questions),
 'total_answers',(select count(*) from public.answers),'resolved_questions',(select count(*) from public.questions where status='resolved'),
 'open_questions',(select count(*) from public.questions where status='open'),'total_votes',(select count(*) from public.votes),
 'new_sellers',(select count(*) from public.seller_cards where created_at>=now()-interval '7 days'),'new_questions',(select count(*) from public.questions where created_at>=now()-interval '7 days'),
 'recent_questions',(select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc),'[]'::jsonb) from (select id,title,platform,topic,status,created_at,is_hidden from public.questions order by created_at desc limit 100) q));
end $$;

-- Optional evidence verification: private screenshot bucket, no phone verification.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('seller-verification','seller-verification',false,5242880,array['image/png','image/jpeg','image/webp'])
on conflict(id) do nothing;
drop policy if exists consult_verification_upload on storage.objects;
create policy consult_verification_upload on storage.objects for insert to authenticated
with check(bucket_id='seller-verification' and (storage.foldername(name))[1]=auth.uid()::text and cardinality(storage.foldername(name))=1);
drop policy if exists consult_verification_read on storage.objects;
create policy consult_verification_read on storage.objects for select to authenticated
using(bucket_id='seller-verification' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin()));
create or replace function public.submit_verification(p_object_path text) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r uuid;
begin
 if u is null or not exists(select 1 from public.profiles where id=u and not is_suspended) then raise exception 'Account unavailable'; end if;
 if split_part(p_object_path,'/',1)<>u::text or not exists(select 1 from storage.objects where bucket_id='seller-verification' and name=p_object_path) then raise exception 'Upload evidence first'; end if;
 if exists(select 1 from public.seller_cards where user_id=u and verified) then raise exception 'Already verified'; end if;
 insert into consult_private.verification_requests(user_id,object_path) values(u,p_object_path) returning id into r; return r;
end $$;
create or replace function public.get_my_verification() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'status',status,'submitted_at',submitted_at,'reviewed_at',reviewed_at,'review_note',review_note) order by submitted_at desc),'[]'::jsonb) from consult_private.verification_requests where user_id=auth.uid();
$$;
create or replace function public.get_admin_verifications(p_status text default 'pending',p_offset integer default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 return (select coalesce(jsonb_agg(to_jsonb(r) order by r.submitted_at desc),'[]'::jsonb) from (select v.id,v.user_id,v.object_path,v.status,v.submitted_at,v.reviewed_at,v.review_note,s.platform,s.category from consult_private.verification_requests v left join public.seller_cards s on s.user_id=v.user_id where p_status='all' or v.status=p_status order by v.submitted_at desc limit 50 offset greatest(coalesce(p_offset,0),0)) r);
end $$;
create or replace function public.review_verification(p_request uuid,p_status text,p_reason text) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid;
begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 if p_status is null or p_status not in ('approved','rejected') or length(trim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'Invalid decision'; end if;
 update consult_private.verification_requests set status=p_status,review_note=trim(p_reason),reviewed_at=now(),reviewed_by=auth.uid() where id=p_request and status='pending' returning user_id into u;
 if u is null then raise exception 'Request unavailable'; end if;
 update public.seller_cards set verified=(p_status='approved') where user_id=u;
 insert into public.admin_action_logs(admin_id,action,target_id,reason) values(auth.uid(),'verification_'||p_status,p_request,trim(p_reason));
 return true;
end $$;

-- Matched-question notifications use non-sensitive titles; payloads never include private profile information.
create or replace function consult_private.notify_matched_question() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.is_hidden or new.privacy_reviewed_at is null then return new; end if;
 insert into public.notifications(user_id,type,title,message,question_id)
 select sc.user_id,'matched_question','A seller needs your advice','A relevant business question is ready to answer.',new.id
 from public.seller_cards sc join public.profiles p on p.id=sc.user_id where sc.id<>new.seller_id and not p.is_suspended
 and (new.platform=any(sc.platforms) or sc.platform=new.platform or sc.category=new.category or new.topic=any(p.expertise))
 order by (case when new.platform=any(sc.platforms) or sc.platform=new.platform then 2 else 0 end + case when sc.category=new.category then 1 else 0 end + case when new.topic=any(p.expertise) then 1 else 0 end) desc,sc.created_at asc limit 20;
 return new;
end $$;
revoke execute on function consult_private.notify_matched_question() from public,anon,authenticated;
drop trigger if exists consult_notify_match on public.questions;
create trigger consult_notify_match after insert on public.questions for each row execute function consult_private.notify_matched_question();

-- Opt-in WhatsApp number is a delivery preference only, never used for authentication.
create or replace function public.set_whatsapp_preference(p_number text,p_opted_in boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_opted_in is null then raise exception 'Authentication required'; end if;
 if not p_opted_in then update consult_private.whatsapp_preferences set opted_in=false,updated_at=now() where user_id=auth.uid(); return true; end if;
 if p_number is null or p_number !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'Provide an E.164 WhatsApp number'; end if;
 insert into consult_private.whatsapp_preferences(user_id,number,opted_in) values(auth.uid(),p_number,true)
 on conflict(user_id) do update set number=excluded.number,opted_in=true,updated_at=now(); return true;
end $$;
create or replace function public.get_whatsapp_preference() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select jsonb_build_object('opted_in',opted_in,'number',number) from consult_private.whatsapp_preferences where user_id=auth.uid()),jsonb_build_object('opted_in',false));
$$;
create or replace function consult_private.queue_whatsapp_notification() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.type in ('matched_question','outcome_reminder') and exists(select 1 from consult_private.whatsapp_preferences where user_id=new.user_id and opted_in) then
 insert into consult_private.whatsapp_outbox(notification_id,user_id,type) values(new.id,new.user_id,new.type) on conflict(notification_id) do nothing;
 end if;
 return new;
end $$;
revoke execute on function consult_private.queue_whatsapp_notification() from public,anon,authenticated;
drop trigger if exists consult_queue_whatsapp on public.notifications;
create trigger consult_queue_whatsapp after insert on public.notifications for each row execute function consult_private.queue_whatsapp_notification();

-- Worker RPCs are service-role only. No secret is used in public application routes.
create or replace function public.claim_whatsapp_jobs(p_limit integer default 10) returns jsonb language sql security definer set search_path='' as $$
 with jobs as (select o.id from consult_private.whatsapp_outbox o join consult_private.whatsapp_preferences p on p.user_id=o.user_id and p.opted_in join public.notifications n on n.id=o.notification_id join public.questions q on q.id=n.question_id and not q.is_hidden
 where o.delivered_at is null and o.attempts<5 and o.available_at<=now() and (o.leased_at is null or o.leased_at<now()-interval '10 minutes') order by o.available_at for update of o skip locked limit least(greatest(coalesce(p_limit,10),1),20)),
 claimed as (update consult_private.whatsapp_outbox o set leased_at=now(),attempts=o.attempts+1 from jobs where o.id=jobs.id returning o.id,o.user_id,o.type,o.notification_id)
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'number',p.number,'type',c.type,'question_id',n.question_id)),'[]'::jsonb) from claimed c join consult_private.whatsapp_preferences p on p.user_id=c.user_id join public.notifications n on n.id=c.notification_id;
$$;
create or replace function public.finish_whatsapp_job(p_id uuid,p_success boolean,p_error text default null) returns boolean language plpgsql security definer set search_path='' as $$
begin
 update consult_private.whatsapp_outbox set delivered_at=case when p_success then now() else null end,leased_at=null,available_at=now()+interval '15 minutes',last_error=case when p_success then null else left(coalesce(p_error,'Delivery failed'),200) end where id=p_id and delivered_at is null and leased_at is not null;
 return found;
end $$;
revoke execute on function public.claim_whatsapp_jobs(integer),public.finish_whatsapp_job(uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.claim_whatsapp_jobs(integer),public.finish_whatsapp_job(uuid,boolean,text) to service_role;

-- Knowledge playbooks source data is only resolved, visible, peer-authored content.
create or replace function public.get_playbook_sources(p_platform text,p_topic text) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(x) order by x.resolved_at desc),'[]'::jsonb) from (
 select q.id,q.title,q.description,q.platform,q.category,q.topic,q.resolved_at,left(a.content,3000) as accepted_answer,o.result as outcome
 from public.questions q join public.answers a on a.id=q.accepted_answer_id and a.question_id=q.id left join consult_private.outcomes o on o.question_id=q.id
 where auth.uid() is not null and q.status='resolved' and q.privacy_reviewed_at is not null and not q.is_hidden and not a.is_hidden
 and (p_platform='all' or q.platform=p_platform) and (p_topic='all' or q.topic=p_topic)
 order by q.resolved_at desc limit 20) x;
$$;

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
    consult_private.seller_card_json(seller_cards.id) as seller_card,

    case
      when questions.identity_mode = 'public'
      then coalesce(
        nullif(consult_private.redact(profiles.public_name,profiles.id,'masked'), ''),
        'Seller'
      )
      else coalesce(
        'Anonymous Seller',
        'Anonymous Seller'
      )
    end as display_name,

    (
      select count(*)
      from public.answers a
      where a.question_id = questions.id and not a.is_hidden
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

  where auth.uid() is not null and not questions.is_hidden

  order by questions.created_at desc
  limit 100
) q;

$function$;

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

    where not q.is_hidden and (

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
      where a.question_id = r.id and not a.is_hidden
    ) as answer_count,

    round(r.score * 100)::integer
      as similarity_score

  from ranked_questions r

  where r.score >= 0.25

  order by r.score desc, r.id

  limit 5;

end;
$function$;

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

  select expertise into v_expertise from public.profiles where id=v_user and not is_suspended;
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
  and not exists(select 1 from public.seller_cards s where s.id=a.seller_id and s.user_id=v_user)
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
-- Private fields can only be written by the validated profile endpoint.
revoke insert,update on public.profiles from authenticated;
grant select on public.profiles to authenticated;

-- The public library exposes only explicitly reviewed, resolved discussions with visible solutions.
-- It never returns a seller identifier, profile, private notes, or hidden content.
create or replace function public.set_answer_public_library_opt_in(p_answer uuid,p_opt_in boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_opt_in is null then raise exception 'Invalid request'; end if;
 update public.answers a set public_library_opt_in=p_opt_in from public.seller_cards sc,public.profiles p,public.questions q
 where a.id=p_answer and a.seller_id=sc.id and sc.user_id=auth.uid() and p.id=sc.user_id and not p.is_suspended and q.id=a.question_id
 and (not p_opt_in or (not q.is_hidden and not a.is_hidden and q.privacy_reviewed_at is not null));
 if not found then raise exception 'Answer unavailable for public sharing'; end if;
 return true;
end $$;
create or replace function public.set_public_library_opt_in(p_question uuid,p_opt_in boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_opt_in is null then raise exception 'Invalid request'; end if;
 update public.questions q set public_library_opt_in=p_opt_in from public.seller_cards sc,public.profiles p
 where q.id=p_question and q.seller_id=sc.id and sc.user_id=auth.uid() and p.id=sc.user_id and not p.is_suspended
 and (not p_opt_in or (q.status='resolved' and not q.is_hidden and q.privacy_reviewed_at is not null and q.privacy_mode<>'open'));
 if not found then raise exception 'Question unavailable for public sharing'; end if;
 return true;
end $$;
create or replace function public.get_public_library(p_search text default '',p_platform text default 'all',p_topic text default 'all',p_category text default 'all',p_limit integer default 20,p_offset integer default 0) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(x) order by x.solution_date desc),'[]'::jsonb) from (
 select q.id,q.title,q.description,q.platform,q.category,q.topic,q.resolved_at as solution_date,a.content as accepted_solution,o.result as outcome,
 case when q.resolved_at<now()-interval '180 days' then 'Review freshness' else 'Recent solution' end as freshness
 from public.questions q join public.answers a on a.id=q.accepted_answer_id and a.question_id=q.id left join consult_private.outcomes o on o.question_id=q.id
 where q.status='resolved' and q.privacy_reviewed_at is not null and q.public_library_opt_in and a.public_library_opt_in and not q.is_hidden and not a.is_hidden
 and (p_platform='all' or q.platform=p_platform) and (p_topic='all' or q.topic=p_topic) and (p_category='all' or q.category=p_category)
 and (coalesce(trim(p_search),'')='' or strpos(lower(q.title||' '||q.description||' '||a.content),lower(left(trim(p_search),200)))>0)
 order by q.resolved_at desc nulls last limit least(greatest(coalesce(p_limit,20),1),50) offset greatest(coalesce(p_offset,0),0)) x;
$$;

-- Do not accidentally expose newly added privileged routines to unauthenticated callers.
-- Internal functions are moved to consult_private; public RPC wrappers run as the caller.
do $migration$
declare r record; sig text; args text; result_type text; invocation text; body text; vol text;
begin
 grant usage on schema consult_private to authenticated,anon,service_role;
 for r in
 select p.oid,p.proname,p.pronargs,p.provolatile,p.prorettype,p.proretset,pg_get_function_arguments(p.oid) as args,
 pg_get_function_identity_arguments(p.oid) as ident,pg_get_function_result(p.oid) as result_type,
 has_function_privilege('authenticated',p.oid,'EXECUTE') as old_auth
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.prosecdef and p.proname in (
 'get_questions','post_question','post_answer','find_similar_questions','get_matched_questions','get_library_questions','consume_ai_request','is_admin',
 'admin_review_report','get_admin_content','admin_set_content_visibility','admin_set_suspension','get_admin_users','get_admin_reports','get_admin_dashboard',
 'get_notifications','mark_notification_read','mark_all_notifications_read','report_content',
 'save_seller_profile','sanitize_my_text','set_answer_public_library_opt_in','set_public_library_opt_in','prepare_question_review','publish_reviewed_question','set_owner_helpful','get_my_seller_card','get_my_outcomes','submit_outcome',
 'submit_verification','get_my_verification','get_admin_verifications','review_verification','set_whatsapp_preference','get_whatsapp_preference',
 'claim_whatsapp_jobs','finish_whatsapp_job','get_playbook_sources','get_public_library',
 'check_seller_suspension','protect_content_visibility','protect_suspension','sync_seller_card','notify_accepted_answer','notify_helpful_vote','notify_new_answer')
 loop
   sig:=format('%I(%s)',r.proname,r.ident);
   execute 'revoke execute on function public.'||sig||' from public,anon,authenticated';
   execute 'alter function public.'||sig||' set schema consult_private';
   if r.prorettype='trigger'::regtype or r.proname='post_question' then continue; end if;
   select coalesce(string_agg('$'||g::text,',' order by g),'') into invocation from generate_series(1,r.pronargs) g;
   body:=format('select %sconsult_private.%I(%s)',case when r.proretset then '* from ' else '' end,r.proname,invocation);
   vol:=case r.provolatile when 's' then 'stable' when 'i' then 'immutable' else 'volatile' end;
   execute format('create function public.%I(%s) returns %s language sql %s security invoker set search_path='''' as %L',r.proname,r.args,r.result_type,vol,body);
   execute 'revoke execute on function public.'||sig||' from public,anon,authenticated';
   if r.proname in ('claim_whatsapp_jobs','finish_whatsapp_job') then
     execute 'grant execute on function consult_private.'||sig||' to service_role';
     execute 'grant execute on function public.'||sig||' to service_role';
   elsif r.proname='get_public_library' then
     execute 'grant execute on function consult_private.'||sig||' to anon,authenticated';
     execute 'grant execute on function public.'||sig||' to anon,authenticated';
   else
     execute 'grant execute on function consult_private.'||sig||' to authenticated';
     execute 'grant execute on function public.'||sig||' to authenticated';
   end if;
 end loop;
end $migration$;
-- Supabase's trigger helper is not an application RPC.
revoke execute on function public.rls_auto_enable() from public,anon,authenticated;
-- An hourly scheduled job works even when the Express application is asleep.
create extension if not exists pg_cron;
select cron.schedule('consult-outcome-reminders','0 * * * *','select consult_private.enqueue_due_outcomes()');
-- Prune expired previews after the retry window; never remove published questions.
select cron.schedule('consult-review-cleanup','17 3 * * *','delete from consult_private.question_reviews where expires_at < now() - interval ''7 days''');
notify pgrst,'reload schema';
