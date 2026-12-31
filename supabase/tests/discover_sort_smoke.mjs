// Isolated PostgreSQL (PGlite) regression test with synthetic tables and roles.
 // Optional test dependency: npm install --prefix /tmp/consult-sql-test @electric-sql/pglite
 // PGLITE_MODULE=file:///tmp/consult-sql-test/node_modules/@electric-sql/pglite/dist/index.js node supabase/tests/discover_sort_smoke.mjs
const { PGlite } = await import(process.env.PGLITE_MODULE || "@electric-sql/pglite");
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const db = new PGlite();
await db.exec(`
create role anon; create role authenticated; create role service_role;
create schema auth; create schema consult_private;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid$$;
create table public.profiles(id uuid primary key, expertise text[], is_suspended boolean);
create table public.seller_cards(id uuid primary key, user_id uuid, platform text, category text, order_band text, platforms text[]);
create table public.questions(id uuid primary key, seller_id uuid, title text, description text, platform text, platforms text[], category text, topic text, topics text[], status text, created_at timestamptz, is_hidden boolean, accepted_answer_id uuid);
create table public.answers(id uuid primary key, seller_id uuid, question_id uuid, is_hidden boolean, owner_helpful boolean);
create table consult_private.outcomes(question_id uuid,result text);
alter table public.profiles enable row level security;
alter table public.seller_cards enable row level security;
alter table public.questions enable row level security;
alter table public.answers enable row level security;
grant usage on schema auth, consult_private to authenticated;
`);
await db.exec(readFileSync(new URL("../migrations/20261230045551_discover_sort_pagination.sql", import.meta.url),"utf8"));
await db.exec(`
insert into public.profiles values ('00000000-0000-0000-0000-000000000001',array['Shipping'],false);
insert into public.seller_cards values
('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','Amazon','Apparel','1k',array['Amazon']),
('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000002','Amazon','Apparel','1k',array['Amazon']),
('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000003','Amazon','Other','other',array['Amazon']);
insert into public.questions
select ('10000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid,
'00000000-0000-0000-0000-000000000002', 'High match '||i,'common returns','Amazon',array['Amazon'],'Apparel','Shipping',array['Shipping'],'open',now()-interval '50 days' + i*interval '1 hour',false,null
from generate_series(1,25) i;
insert into public.questions
select ('10000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid,
case when i=29 then '00000000-0000-0000-0000-000000000001'::uuid else '00000000-0000-0000-0000-000000000003'::uuid end,
case when i=26 then 'Newest unique % literal' when i=27 then 'Most discussed' else 'Excluded '||i end,'special','Amazon',array['Amazon'],'Other','Other',array['Other'],case when i=30 then 'resolved' else 'open' end,now()- (i-26)*interval '1 hour',i=28,null
from generate_series(26,31) i;
insert into public.answers select gen_random_uuid(),'00000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000027',i=6,false from generate_series(1,6)i;
insert into public.answers values (gen_random_uuid(),'00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000031',false,false);
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
`);
const feed = async (type,sort,limit=20,offset=0,search="",saved=null) => (await db.query("select * from public.get_discover_questions($1,$2,$3,$4,$5,$6::uuid[])", [type,sort,limit,offset,search,saved])).rows;
for (const mode of ["to_answer","like_you"]) {
  const rel=await feed(mode,"relevant");
  assert.equal(rel.length,20); assert.ok(rel.every(x=>x.title.startsWith("High match")));
  assert.equal((await feed(mode,"latest"))[0].title,"Newest unique % literal");
  const discussed=await feed(mode,"discussed"); assert.equal(discussed[0].title,"Most discussed"); assert.equal(Number(discussed[0].answer_count),5);
  for(const sort of ["relevant","latest","discussed"]) {
    const pages=[...await feed(mode,sort,20,0),...await feed(mode,sort,20,20)];
    assert.equal(pages.length,new Set(pages.map(x=>x.id)).size);
    assert.equal(pages.length,mode==="to_answer"?27:29);
    assert.ok(!pages.some(x=>x.id.endsWith("028")||x.id.endsWith("029")));
    if(mode==="to_answer") assert.ok(!pages.some(x=>x.id.endsWith("030")||x.id.endsWith("031")));
  }
  assert.equal((await feed(mode,"relevant",20,0,"%")).length,1);
  assert.equal((await feed(mode,"relevant",20,0,"Newest")).length,1);
  assert.equal((await feed(mode,"latest",20,0,"",["10000000-0000-0000-0000-000000000027"]))[0].title,"Most discussed");
  assert.equal((await feed(mode,"latest",20,0,"",[])).length,0);
}
await assert.rejects(feed("wrong","latest"),/Invalid feed type/);
await assert.rejects(feed("like_you","wrong"),/Invalid sort type/);
await assert.rejects(feed("like_you","latest",51),/Invalid pagination/);
await assert.rejects(feed("like_you","latest",20,-1),/Invalid pagination/);
await db.exec("select set_config('request.jwt.claim.sub','',false)");
await assert.rejects(feed("like_you","latest"),/Authentication required/);
await db.exec("reset role; set role anon");
await assert.rejects(feed("like_you","latest"),/permission denied/);
await db.exec("reset role; update profiles set is_suspended=true; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false)");
await assert.rejects(feed("like_you","latest"),/Account unavailable/);
console.log("PASS: actual migration on isolated Postgres: all sorts, >20 matches, two pages, both feeds, search, bookmarks, hidden/self/resolved/already answered, visible answer counts, auth/permissions and bounds");
await db.close();
