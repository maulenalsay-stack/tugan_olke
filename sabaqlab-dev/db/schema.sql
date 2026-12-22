-- ============================================================
-- Sabaq Lab: дерекқор (Supabase / PostgreSQL)
-- Supabase → SQL Editor ішіне толық қойып, Run басыңыз.
-- Кейін бірінші әкімшіні ашыңыз:
--   select sl_bootstrap_admin('admin', 'КҮШТІ-ҚҰПИЯСӨЗ', 'Әкімші');
-- Қайта іске қосуға болады: кестелер сақталады, функциялар жаңарады.
-- ============================================================
create extension if not exists pgcrypto with schema extensions;
set search_path = public, extensions;

-- ---------- кестелер ----------
create table if not exists sl_users(
  id bigserial primary key,
  login text unique not null,
  pass_hash text not null,
  name text not null,
  role text not null default 'teacher' check (role in ('teacher','admin')),
  phone text default '',
  school text default '',
  city text default '',
  note text default '',
  blocked boolean not null default false,
  created_at timestamptz not null default now(),
  last_login timestamptz
);

create table if not exists sl_sessions(
  token text primary key,
  user_id bigint not null references sl_users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
create index if not exists sl_sessions_user on sl_sessions(user_id);

-- Өнімдер: пән (subject) немесе жиынтық (bundle)
create table if not exists sl_products(
  id text primary key,                  -- 'g5-kt', 'g5-ad', 'b-g5', 'b-all'
  kind text not null check (kind in ('subject','bundle')),
  grade int,                            -- пәнде: 5..9
  subject text,                         -- 'kt' (қазақ тілі) | 'ad' (әдебиет)
  publisher text default '',
  title text not null,
  descr text default '',
  price int not null default 0,
  includes text[] not null default '{}', -- жиынтықта: пән өнімдерінің id-лері
  active boolean not null default true,
  sort int not null default 0
);

create table if not exists sl_access(
  user_id bigint not null references sl_users(id) on delete cascade,
  product_id text not null references sl_products(id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by bigint references sl_users(id) on delete set null,
  lead_id bigint,
  primary key(user_id, product_id)
);

create table if not exists sl_leads(
  id bigserial primary key,
  user_id bigint references sl_users(id) on delete set null,
  name text not null,
  phone text not null,
  school text default '',
  items text[] not null default '{}',
  total int not null default 0,
  status text not null default 'new' check (status in ('new','paid','done','rejected')),
  note text default '',
  created_at timestamptz not null default now(),
  done_at timestamptz
);

create table if not exists sl_lessons(
  id text primary key,                  -- 'g5-kt-3-01'
  grade int not null,
  subject text not null check (subject in ('kt','ad')),
  quarter int not null check (quarter between 1 and 4),
  n int not null,
  title text not null,
  section text default '',
  kind text not null default 'lesson' check (kind in ('lesson','bjb','tjb','result')),
  html_path text,                       -- қоймадағы жол: 'g5/kt/3/01.html'
  kmzh_path text,                       -- 'g5/kt/3/01.docx'
  html_size int,
  created_at timestamptz not null default now()
);
create index if not exists sl_lessons_gsq on sl_lessons(grade, subject, quarter, n);

create table if not exists sl_visuals(
  id bigserial primary key,
  grade int not null,
  subject text not null check (subject in ('kt','ad')),
  quarter int,
  lesson_id text references sl_lessons(id) on delete set null,
  section text default '',
  title text not null,
  path text not null,
  mime text default 'image/png',
  size int,
  created_at timestamptz not null default now()
);
create index if not exists sl_visuals_gs on sl_visuals(grade, subject);

-- Мұғалімнің өзі құрастырған БЖБ / ТЖБ
create table if not exists sl_bjb(
  id bigserial primary key,
  user_id bigint not null references sl_users(id) on delete cascade,
  grade int not null,
  subject text not null,
  quarter int not null,
  kind text not null check (kind in ('БЖБ','ТЖБ')),
  no int,
  title text not null default '',
  section text default '',
  minutes int default 20,
  items jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sl_bjb_user on sl_bjb(user_id);

-- Дайын үлгілер банкі (әкімші толтырады)
create table if not exists sl_bank(
  id bigserial primary key,
  grade int not null,
  subject text not null,
  quarter int not null,
  kind text not null check (kind in ('БЖБ','ТЖБ')),
  no int,
  title text not null,
  section text default '',
  minutes int default 20,
  items jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table if not exists sl_settings(k text primary key, v jsonb not null);

alter table sl_lessons add column if not exists free boolean not null default false;
-- Баспа кілті: '' — негізгі (Арман-ПВ), 'ata' — Атамұра. Өнім, сабақ, көрнекілік осы кілтпен байланысады.
alter table sl_products add column if not exists pk text not null default '';
-- Акциялық өнімнің мерзімі: ends_at өткен соң сайтта көрінбейді және өтінімге алынбайды
alter table sl_products add column if not exists ends_at timestamptz;
alter table sl_lessons add column if not exists pk text not null default '';
alter table sl_visuals add column if not exists pk text not null default '';
alter table sl_bjb add column if not exists meta jsonb not null default '{}';
alter table sl_bank add column if not exists meta jsonb not null default '{}';

create table if not exists sl_events(
  id bigserial primary key,
  user_id bigint references sl_users(id) on delete cascade,
  kind text not null,                   -- 'login','open','download','bjb'
  ref text default '',
  at timestamptz not null default now()
);
create index if not exists sl_events_at on sl_events(at desc);

create table if not exists sl_fails(
  key text not null,
  at timestamptz not null default now()
);
create index if not exists sl_fails_key on sl_fails(key, at);

-- Кестелерге тікелей қол жеткізу жабық: тек төмендегі функциялар арқылы
do $$ declare t text; begin
  foreach t in array array['sl_users','sl_sessions','sl_products','sl_access','sl_leads','sl_lessons','sl_visuals','sl_bjb','sl_bank','sl_settings','sl_events','sl_fails'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
  end loop;
end $$;

-- ---------- бастапқы деректер ----------
insert into sl_settings(k, v) values ('public', jsonb_build_object(
  'brand','Ертең',
  'kaspi_phone','', 'kaspi_name','',
  'contact_phone','', 'contact_text','Сұрақ болса, WhatsApp-қа жазыңыз.',
  'promo','3–4-тоқсанның барлық сабағы: слайд, ҚМЖ, көрнекілік және БЖБ/ТЖБ құрастырғыш.'
)) on conflict (k) do nothing;

insert into sl_products(id, kind, grade, subject, publisher, title, price, sort) values
  ('g5-kt','subject',5,'kt','Арман-ПВ','5-сынып · Қазақ тілі',3000,51),
  ('g5-ad','subject',5,'ad','Арман-ПВ','5-сынып · Қазақ әдебиеті',3000,52),
  ('g6-kt','subject',6,'kt','Арман-ПВ','6-сынып · Қазақ тілі',3000,61),
  ('g6-ad','subject',6,'ad','Арман-ПВ','6-сынып · Қазақ әдебиеті',3000,62),
  ('g7-kt','subject',7,'kt','Арман-ПВ','7-сынып · Қазақ тілі',3000,71),
  ('g7-ad','subject',7,'ad','Арман-ПВ','7-сынып · Қазақ әдебиеті',3000,72),
  ('g8-kt','subject',8,'kt','Арман-ПВ','8-сынып · Қазақ тілі',3000,81),
  ('g8-ad','subject',8,'ad','Арман-ПВ','8-сынып · Қазақ әдебиеті',3000,82),
  ('g9-kt','subject',9,'kt','Арман-ПВ','9-сынып · Қазақ тілі',3000,91),
  ('g9-ad','subject',9,'ad','Арман-ПВ','9-сынып · Қазақ әдебиеті',3000,92)
on conflict (id) do nothing;
insert into sl_products(id, kind, title, descr, price, includes, sort) values
  ('b-g5','bundle','5-сынып · екі пән','Қазақ тілі + Қазақ әдебиеті',5000,'{g5-kt,g5-ad}',10),
  ('b-g6','bundle','6-сынып · екі пән','Қазақ тілі + Қазақ әдебиеті',5000,'{g6-kt,g6-ad}',11),
  ('b-g7','bundle','7-сынып · екі пән','Қазақ тілі + Қазақ әдебиеті',5000,'{g7-kt,g7-ad}',12),
  ('b-g8','bundle','8-сынып · екі пән','Қазақ тілі + Қазақ әдебиеті',5000,'{g8-kt,g8-ad}',13),
  ('b-g9','bundle','9-сынып · екі пән','Қазақ тілі + Қазақ әдебиеті',5000,'{g9-kt,g9-ad}',14),
  ('b-all','bundle','Толық пакет · 5–9-сынып','Бес сыныптың екі пәні де (10 пән)',20000,
   '{g5-kt,g5-ad,g6-kt,g6-ad,g7-kt,g7-ad,g8-kt,g8-ad,g9-kt,g9-ad}',1)
on conflict (id) do nothing;
-- Атамұра баспасы (pk = 'ata')
insert into sl_products(id, kind, grade, subject, publisher, pk, title, price, sort) values
  ('g5-kt-ata','subject',5,'kt','Атамұра','ata','5-сынып · Қазақ тілі · Атамұра',3000,53),
  ('g5-ad-ata','subject',5,'ad','Атамұра','ata','5-сынып · Қазақ әдебиеті · Атамұра',3000,54),
  ('g6-kt-ata','subject',6,'kt','Атамұра','ata','6-сынып · Қазақ тілі · Атамұра',3000,63),
  ('g6-ad-ata','subject',6,'ad','Атамұра','ata','6-сынып · Қазақ әдебиеті · Атамұра',3000,64),
  ('g7-kt-ata','subject',7,'kt','Атамұра','ata','7-сынып · Қазақ тілі · Атамұра',3000,73),
  ('g7-ad-ata','subject',7,'ad','Атамұра','ata','7-сынып · Қазақ әдебиеті · Атамұра',3000,74),
  ('g8-kt-ata','subject',8,'kt','Атамұра','ata','8-сынып · Қазақ тілі · Атамұра',3000,83),
  ('g8-ad-ata','subject',8,'ad','Атамұра','ata','8-сынып · Қазақ әдебиеті · Атамұра',3000,84),
  ('g9-kt-ata','subject',9,'kt','Атамұра','ata','9-сынып · Қазақ тілі · Атамұра',3000,93),
  ('g9-ad-ata','subject',9,'ad','Атамұра','ata','9-сынып · Қазақ әдебиеті · Атамұра',3000,94)
on conflict (id) do nothing;
insert into sl_products(id, kind, title, descr, price, includes, sort) values
  ('b-g5-ata','bundle','5-сынып · екі пән · Атамұра','Қазақ тілі + Қазақ әдебиеті (Атамұра)',5000,'{g5-kt-ata,g5-ad-ata}',10),
  ('b-g6-ata','bundle','6-сынып · екі пән · Атамұра','Қазақ тілі + Қазақ әдебиеті (Атамұра)',5000,'{g6-kt-ata,g6-ad-ata}',11),
  ('b-g7-ata','bundle','7-сынып · екі пән · Атамұра','Қазақ тілі + Қазақ әдебиеті (Атамұра)',5000,'{g7-kt-ata,g7-ad-ata}',12),
  ('b-g8-ata','bundle','8-сынып · екі пән · Атамұра','Қазақ тілі + Қазақ әдебиеті (Атамұра)',5000,'{g8-kt-ata,g8-ad-ata}',13),
  ('b-g9-ata','bundle','9-сынып · екі пән · Атамұра','Қазақ тілі + Қазақ әдебиеті (Атамұра)',5000,'{g9-kt-ata,g9-ad-ata}',14)
on conflict (id) do nothing;
-- Толық пакетке Атамұра да кіреді
update sl_products set includes = includes || array['g5-kt-ata','g5-ad-ata'],
       descr = 'Бес сыныптың екі пәні де + 5-сынып Атамұра (12 пән)'
 where id = 'b-all' and not ('g5-kt-ata' = any(includes));
update sl_products set includes = includes || array['g6-kt-ata','g6-ad-ata'],
       descr = 'Бес сыныптың екі пәні де + 5–6-сынып Атамұра (14 пән)'
 where id = 'b-all' and not ('g6-kt-ata' = any(includes));
update sl_products set includes = includes || array['g7-kt-ata','g7-ad-ata'],
       descr = 'Бес сыныптың екі пәні де + 5–7-сынып Атамұра (16 пән)'
 where id = 'b-all' and not ('g7-kt-ata' = any(includes));
update sl_products set includes = includes || array['g8-kt-ata','g8-ad-ata'],
       descr = 'Бес сыныптың екі пәні де + 5–8-сынып Атамұра (18 пән)'
 where id = 'b-all' and not ('g8-kt-ata' = any(includes));
update sl_products set includes = includes || array['g9-kt-ata','g9-ad-ata'],
       descr = 'Бес сыныптың екі пәні де + 5–9-сынып Атамұра (20 пән)'
 where id = 'b-all' and not ('g9-kt-ata' = any(includes));

-- Жаңа жыл акциясы: 5–9-сыныптың барлық пәні бір баспа бойынша 9 990 ₸, 2027 жылғы 1 қаңтарға дейін (Алматы уақыты)
insert into sl_products(id, kind, title, descr, price, includes, sort, ends_at) values
  ('p-ny-arman','bundle','Акция · Арман-ПВ · 5–9-сынып','Бес сыныптың қазақ тілі мен әдебиеті (10 пән), Арман-ПВ',9990,
   '{g5-kt,g5-ad,g6-kt,g6-ad,g7-kt,g7-ad,g8-kt,g8-ad,g9-kt,g9-ad}',2,'2027-01-01 00:00:00+05'),
  ('p-ny-ata','bundle','Акция · Атамұра · 5–9-сынып','Бес сыныптың қазақ тілі мен әдебиеті (10 пән), Атамұра',9990,
   '{g5-kt-ata,g5-ad-ata,g6-kt-ata,g6-ad-ata,g7-kt-ata,g7-ad-ata,g8-kt-ata,g8-ad-ata,g9-kt-ata,g9-ad-ata}',3,'2027-01-01 00:00:00+05')
on conflict (id) do nothing;

-- ============================================================
-- Көмекші функциялар (сырттан шақырылмайды)
-- ============================================================
create or replace function sl_uid(p_token text) returns bigint
language plpgsql security definer set search_path = public, extensions as $$
declare u bigint; b boolean;
begin
  select s.user_id, us.blocked into u, b from sl_sessions s join sl_users us on us.id = s.user_id
   where s.token = p_token and s.expires_at > now();
  if u is null then raise exception 'AUTH'; end if;
  if b then raise exception 'BLOCKED'; end if;
  return u;
end $$;

create or replace function sl_admin(p_token text) returns bigint
language plpgsql security definer set search_path = public, extensions as $$
declare u bigint;
begin
  u := sl_uid(p_token);
  if not exists (select 1 from sl_users where id = u and role = 'admin') then raise exception 'ADMIN_ONLY'; end if;
  return u;
end $$;

create or replace function sl_is_admin(p_uid bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from sl_users where id = p_uid and role = 'admin') $$;

-- Пайдаланушы осы сынып/пәнге рұқсаты бар ма
-- (баспасы кез келген: БЖБ банкі үшін)
create or replace function sl_has(p_uid bigint, p_grade int, p_subject text) returns boolean
language sql stable security definer set search_path = public as $$
  select sl_is_admin(p_uid) or exists(
    select 1 from sl_access a join sl_products p on p.id = a.product_id
     where a.user_id = p_uid and p.kind = 'subject' and p.grade = p_grade and p.subject = p_subject) $$;
-- нақты баспа бойынша (сабақ, көрнекілік, файл)
create or replace function sl_has(p_uid bigint, p_grade int, p_subject text, p_pk text) returns boolean
language sql stable security definer set search_path = public as $$
  select sl_is_admin(p_uid) or exists(
    select 1 from sl_access a join sl_products p on p.id = a.product_id
     where a.user_id = p_uid and p.kind = 'subject' and p.grade = p_grade and p.subject = p_subject and p.pk = coalesce(p_pk,'')) $$;

-- Жиынтықты пән өнімдеріне жаю
create or replace function sl_expand(p_items text[]) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct x order by x), '{}') from (
    select p.id x from sl_products p where p.kind = 'subject' and p.id = any(p_items)
    union
    select unnest(p.includes) from sl_products p where p.kind = 'bundle' and p.id = any(p_items)
  ) t $$;

create or replace function sl_rate(p_key text, p_max int, p_window interval) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from sl_fails where at < now() - interval '1 day';
  if (select count(*) from sl_fails where key = p_key and at > now() - p_window) >= p_max then
    raise exception 'TOO_MANY';
  end if;
end $$;

create or replace function sl_check_login(p_login text) returns text
language plpgsql immutable set search_path = public as $$
declare l text := lower(trim(coalesce(p_login,'')));
begin
  if l !~ '^[a-z0-9._-]{3,32}$' then raise exception 'BAD_LOGIN_FORMAT'; end if;
  return l;
end $$;

create or replace function sl_user_json(p_uid bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id',u.id,'login',u.login,'name',u.name,'role',u.role,'phone',u.phone,
    'school',u.school,'city',u.city,'created_at',u.created_at,
    'access', coalesce((select jsonb_agg(a.product_id order by a.product_id) from sl_access a where a.user_id = u.id), '[]'))
  from sl_users u where u.id = p_uid $$;

-- ============================================================
-- Бірінші әкімші (тек SQL Editor-дан)
-- ============================================================
create or replace function sl_bootstrap_admin(p_login text, p_password text, p_name text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare l text := sl_check_login(p_login);
begin
  if length(p_password) < 8 then raise exception 'SHORT_PASSWORD'; end if;
  insert into sl_users(login, pass_hash, name, role) values (l, crypt(p_password, gen_salt('bf')), p_name, 'admin')
  on conflict (login) do update set pass_hash = excluded.pass_hash, role = 'admin', name = excluded.name, blocked = false;
  return 'OK: ' || l;
end $$;

-- ============================================================
-- Ашық функциялар
-- ============================================================
create or replace function public_info() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'settings', (select v from sl_settings where k = 'public'),
    'products', coalesce((select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'grade',grade,'subject',subject,
        'publisher',publisher,'pk',pk,'title',title,'descr',descr,'price',price,'includes',includes,'ends_at',ends_at) order by sort, id)
        from sl_products where active and (ends_at is null or ends_at > now())), '[]'),
    'lessons', coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'g',l.grade,'s',l.subject,'q',l.quarter,'n',l.n,
        't',l.title,'sec',l.section,'k',l.kind,'h',l.html_path is not null,'m',l.kmzh_path is not null,
        'v',(select count(*) from sl_visuals v where v.lesson_id = l.id),'f',l.free,'fp',case when l.free then l.html_path end,
        'fk',case when l.free then l.kmzh_path end,
        'fv',case when l.free then (select v.path from sl_visuals v where v.lesson_id = l.id order by v.id limit 1) end,
        'p',l.pk) order by l.grade, l.subject, l.quarter, l.n)
        from sl_lessons l), '[]'),
    'visual_counts', coalesce((select jsonb_object_agg(grade || '-' || subject || case when pk <> '' then '-' || pk else '' end, c) from
        (select grade, subject, pk, count(*) c from sl_visuals group by 1,2,3) x), '{}')
  ) $$;

create or replace function lead_create(p_name text, p_phone text, p_school text, p_items text[], p_token text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u bigint; ph text := regexp_replace(coalesce(p_phone,''), '\D', '', 'g'); its text[]; tot int; lid bigint;
begin
  if p_token is not null and p_token <> '' then u := sl_uid(p_token); end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(ph) < 10 then raise exception 'BAD_INPUT'; end if;
  select coalesce(array_agg(id order by sort), '{}'), coalesce(sum(price),0) into its, tot
    from sl_products where active and (ends_at is null or ends_at > now()) and id = any(coalesce(p_items,'{}'));
  if cardinality(its) = 0 then raise exception 'BAD_INPUT'; end if;
  perform sl_rate('lead:' || ph, 3, interval '10 minutes');
  perform sl_rate('lead:all', 60, interval '10 minutes');
  insert into sl_fails(key) values ('lead:' || ph), ('lead:all');
  insert into sl_leads(user_id, name, phone, school, items, total)
    values (u, left(trim(p_name),120), ph, left(trim(coalesce(p_school,'')),200), its, tot) returning id into lid;
  return jsonb_build_object('id', lid, 'total', tot, 'items', its);
end $$;

create or replace function login(p_login text, p_password text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare l text := lower(trim(coalesce(p_login,''))); u sl_users; tok text;
begin
  perform sl_rate('login:' || l, 8, interval '15 minutes');
  select * into u from sl_users where login = l;
  if u.id is null or u.pass_hash <> crypt(coalesce(p_password,''), u.pass_hash) then
    insert into sl_fails(key) values ('login:' || l);
    return jsonb_build_object('error', 'BAD_LOGIN');  -- exception емес: әйтпесе сәтсіз әрекет жазбасы өшіп қалады
  end if;
  if u.blocked then return jsonb_build_object('error', 'BLOCKED'); end if;
  tok := encode(gen_random_bytes(24), 'hex');
  insert into sl_sessions(token, user_id) values (tok, u.id);
  delete from sl_sessions where expires_at < now();
  update sl_users set last_login = now() where id = u.id;
  insert into sl_events(user_id, kind) values (u.id, 'login');
  return jsonb_build_object('token', tok, 'role', u.role, 'name', u.name);
end $$;

create or replace function logout(p_token text) returns void
language sql security definer set search_path = public as $$
  delete from sl_sessions where token = p_token $$;

create or replace function me(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u bigint := sl_uid(p_token);
begin
  update sl_sessions set expires_at = now() + interval '30 days' where token = p_token;
  return sl_user_json(u);
end $$;

create or replace function change_password(p_token text, p_old text, p_new text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare u bigint := sl_uid(p_token);
begin
  if length(coalesce(p_new,'')) < 6 then raise exception 'SHORT_PASSWORD'; end if;
  if not exists(select 1 from sl_users where id = u and pass_hash = crypt(coalesce(p_old,''), pass_hash)) then
    raise exception 'BAD_PASSWORD'; end if;
  update sl_users set pass_hash = crypt(p_new, gen_salt('bf')) where id = u;
  delete from sl_sessions where user_id = u and token <> p_token;
end $$;

-- Мұғалімнің кітапханасы: рұқсаты бар сабақтар мен көрнекіліктер
create or replace function my_library(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u bigint := sl_uid(p_token); adm boolean := sl_is_admin(u);
begin
  return jsonb_build_object(
    'lessons', coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'g',l.grade,'s',l.subject,'q',l.quarter,'n',l.n,
        't',l.title,'sec',l.section,'k',l.kind,'html',l.html_path,'kmzh',l.kmzh_path,'f',l.free,'p',l.pk) order by l.grade,l.subject,l.quarter,l.n)
      from sl_lessons l where adm or sl_has(u, l.grade, l.subject, l.pk)), '[]'),
    'visuals', coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'g',v.grade,'s',v.subject,'q',v.quarter,
        'lesson',v.lesson_id,'sec',v.section,'t',v.title,'path',v.path,'mime',v.mime,'p',v.pk) order by v.grade,v.subject,v.quarter,v.id)
      from sl_visuals v where adm or sl_has(u, v.grade, v.subject, v.pk)), '[]'));
end $$;

-- Edge Function шақырады (тек service_role): файлға рұқсат бар ма?
-- Жол үлгісі: g5/kt/... — сынып пен пән жолдың басынан алынады.
create or replace function sl_file_check(p_token text, p_path text, p_op text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u bigint; m text[]; adm boolean;
begin
  -- тегін сабақ: слайд, ҚМЖ және көрнекілік тіркелусіз ашылады
  if p_op in ('get','download') and (
       exists(select 1 from sl_lessons where free and (html_path = p_path or kmzh_path = p_path))
    or exists(select 1 from sl_visuals v join sl_lessons l on l.id = v.lesson_id where l.free and v.path = p_path)) then
    return jsonb_build_object('ok', true);
  end if;
  u := sl_uid(p_token); adm := sl_is_admin(u);
  if p_path is null or p_path ~ '\.\.' or p_path !~ '^g([5-9]|1[01])/(kt|ad)/[A-Za-z0-9._/-]+$' then raise exception 'BAD_INPUT'; end if;
  if p_op = 'put' or p_op = 'delete' then
    if not adm then raise exception 'ADMIN_ONLY'; end if;
    return jsonb_build_object('ok', true);
  end if;
  -- жол: g5/kt/... (негізгі баспа) немесе g5/kt/ata/... (Атамұра)
  m := regexp_match(p_path, '^g([5-9]|1[01])/(kt|ad)/(?:(ata(?:-[a-z]+)?)/)?');
  if not sl_has(u, m[1]::int, m[2], coalesce(m[3], '')) then raise exception 'FORBIDDEN'; end if;
  if p_op in ('get','download') then
    insert into sl_events(user_id, kind, ref) values (u, case when p_op = 'download' then 'download' else 'open' end, p_path);
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- БЖБ / ТЖБ ----------
create or replace function bjb_list(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u bigint := sl_uid(p_token);
begin
  return jsonb_build_object(
    'mine', coalesce((select jsonb_agg(jsonb_build_object('id',id,'g',grade,'s',subject,'q',quarter,'kind',kind,'no',no,
        'title',title,'sec',section,'minutes',minutes,'n',jsonb_array_length(items),'updated',updated_at) order by updated_at desc)
      from sl_bjb where user_id = u), '[]'),
    'bank', coalesce((select jsonb_agg(jsonb_build_object('id',id,'g',grade,'s',subject,'q',quarter,'kind',kind,'no',no,
        'title',title,'sec',section,'minutes',minutes,'n',jsonb_array_length(items)) order by grade,subject,quarter,kind,no)
      from sl_bank b where sl_has(u, b.grade, b.subject)), '[]'));
end $$;

create or replace function bjb_get(p_token text, p_id bigint, p_bank boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u bigint := sl_uid(p_token); r jsonb;
begin
  if p_bank then
    select to_jsonb(b) into r from sl_bank b where id = p_id and sl_has(u, b.grade, b.subject);
  else
    select to_jsonb(b) into r from sl_bjb b where id = p_id and user_id = u;
  end if;
  if r is null then raise exception 'NOT_FOUND'; end if;
  return r;
end $$;

create or replace function bjb_save(p_token text, p_doc jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u bigint := sl_uid(p_token); g int := (p_doc->>'grade')::int; s text := p_doc->>'subject'; nid bigint;
begin
  if g is null or s not in ('kt','ad') or (p_doc->>'kind') not in ('БЖБ','ТЖБ') or jsonb_typeof(p_doc->'items') <> 'array' then
    raise exception 'BAD_INPUT'; end if;
  if not sl_has(u, g, s) then raise exception 'FORBIDDEN'; end if;
  if length(p_doc::text) > 400000 then raise exception 'TOO_BIG'; end if;
  if (p_doc->>'id') is not null and (p_doc->>'id') <> '' then
    update sl_bjb set grade = g, subject = s, quarter = (p_doc->>'quarter')::int, kind = p_doc->>'kind',
      no = nullif(p_doc->>'no','')::int, title = coalesce(p_doc->>'title',''), section = coalesce(p_doc->>'section',''),
      minutes = coalesce(nullif(p_doc->>'minutes','')::int, 20), items = p_doc->'items',
      meta = coalesce(p_doc->'meta','{}'), updated_at = now()
     where id = (p_doc->>'id')::bigint and user_id = u returning id into nid;
    if nid is null then raise exception 'NOT_FOUND'; end if;
  else
    if (select count(*) from sl_bjb where user_id = u) >= 300 then raise exception 'LIMIT'; end if;
    insert into sl_bjb(user_id, grade, subject, quarter, kind, no, title, section, minutes, items, meta)
    values (u, g, s, (p_doc->>'quarter')::int, p_doc->>'kind', nullif(p_doc->>'no','')::int, coalesce(p_doc->>'title',''),
      coalesce(p_doc->>'section',''), coalesce(nullif(p_doc->>'minutes','')::int, 20), p_doc->'items', coalesce(p_doc->'meta','{}')) returning id into nid;
    insert into sl_events(user_id, kind, ref) values (u, 'bjb', nid::text);
  end if;
  return jsonb_build_object('id', nid);
end $$;

create or replace function bjb_delete(p_token text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare u bigint := sl_uid(p_token);
begin delete from sl_bjb where id = p_id and user_id = u; end $$;

-- ============================================================
-- Әкімші функциялары
-- ============================================================
create or replace function admin_overview(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  return jsonb_build_object(
    'teachers', (select count(*) from sl_users where role = 'teacher'),
    'paying', (select count(distinct user_id) from sl_access),
    'leads_new', (select count(*) from sl_leads where status in ('new','paid')),
    'revenue', (select coalesce(sum(total),0) from sl_leads where status = 'done'),
    'revenue_30', (select coalesce(sum(total),0) from sl_leads where status = 'done' and done_at > now() - interval '30 days'),
    'lessons', (select count(*) from sl_lessons),
    'visuals', (select count(*) from sl_visuals),
    'bjb', (select count(*) from sl_bjb),
    'active_7', (select count(distinct user_id) from sl_events where at > now() - interval '7 days'),
    'downloads_7', (select count(*) from sl_events where kind in ('download','open') and at > now() - interval '7 days'),
    'by_product', coalesce((select jsonb_object_agg(product_id, c) from (select product_id, count(*) c from sl_access group by 1) x), '{}'),
    'content', coalesce((select jsonb_object_agg(k, c) from (select 'g'||grade||'-'||subject||case when pk <> '' then '-'||pk else '' end k, count(*) c from sl_lessons group by 1) x), '{}'),
    'recent', coalesce((select jsonb_agg(x) from (select e.kind, e.ref, e.at, u.name from sl_events e
        left join sl_users u on u.id = e.user_id order by e.at desc limit 40) x), '[]')
  );
end $$;

create or replace function admin_teachers(p_token text, p_q text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token); q text := '%' || lower(coalesce(p_q,'')) || '%';
begin
  return coalesce((select jsonb_agg(x order by x->>'created_at' desc) from (
    select jsonb_build_object('id',u.id,'login',u.login,'name',u.name,'role',u.role,'phone',u.phone,'school',u.school,
      'city',u.city,'note',u.note,'blocked',u.blocked,'created_at',u.created_at,'last_login',u.last_login,
      'access',coalesce((select jsonb_agg(product_id order by product_id) from sl_access where user_id = u.id),'[]'),
      'bjb',(select count(*) from sl_bjb where user_id = u.id),
      'events_7',(select count(*) from sl_events e where e.user_id = u.id and e.at > now() - interval '7 days')) x
    from sl_users u
    where lower(u.name || ' ' || u.login || ' ' || u.phone || ' ' || u.school || ' ' || u.city) like q
    limit 500) t), '[]');
end $$;

create or replace function admin_create_teacher(p_token text, p_name text, p_login text, p_password text,
  p_phone text default '', p_school text default '', p_city text default '', p_products text[] default '{}', p_lead bigint default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare a bigint := sl_admin(p_token); l text := sl_check_login(p_login); nid bigint;
begin
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'BAD_NAME'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'SHORT_PASSWORD'; end if;
  if exists(select 1 from sl_users where login = l) then raise exception 'LOGIN_TAKEN'; end if;
  insert into sl_users(login, pass_hash, name, phone, school, city)
    values (l, crypt(p_password, gen_salt('bf')), trim(p_name), regexp_replace(coalesce(p_phone,''),'\D','','g'),
            trim(coalesce(p_school,'')), trim(coalesce(p_city,''))) returning id into nid;
  insert into sl_access(user_id, product_id, granted_by, lead_id)
    select nid, x, a, p_lead from unnest(sl_expand(p_products)) x on conflict do nothing;
  if p_lead is not null then
    update sl_leads set status = 'done', done_at = now(), user_id = nid where id = p_lead;
  end if;
  return sl_user_json(nid);
end $$;

create or replace function admin_update_teacher(p_token text, p_id bigint, p_patch jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  update sl_users set
    name = coalesce(nullif(trim(p_patch->>'name'),''), name),
    phone = coalesce(regexp_replace(p_patch->>'phone','\D','','g'), phone),
    school = coalesce(p_patch->>'school', school),
    city = coalesce(p_patch->>'city', city),
    note = coalesce(p_patch->>'note', note),
    blocked = coalesce((p_patch->>'blocked')::boolean, blocked)
  where id = p_id and (id <> a or coalesce((p_patch->>'blocked')::boolean, false) = false);
  if coalesce((p_patch->>'blocked')::boolean, false) then delete from sl_sessions where user_id = p_id; end if;
  return sl_user_json(p_id);
end $$;

create or replace function admin_reset_password(p_token text, p_id bigint, p_password text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare a bigint := sl_admin(p_token);
begin
  if length(coalesce(p_password,'')) < 6 then raise exception 'SHORT_PASSWORD'; end if;
  update sl_users set pass_hash = crypt(p_password, gen_salt('bf')) where id = p_id;
  delete from sl_sessions where user_id = p_id;
end $$;

-- Рұқсат беру/алу. p_on = true → берілді. Жиынтық id-сі берілсе, ішіндегі пәндердің бәріне қолданылады.
create or replace function admin_set_access(p_token text, p_id bigint, p_products text[], p_on boolean, p_lead bigint default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  if p_on then
    insert into sl_access(user_id, product_id, granted_by, lead_id)
      select p_id, x, a, p_lead from unnest(sl_expand(p_products)) x on conflict do nothing;
    if p_lead is not null then update sl_leads set status = 'done', done_at = now(), user_id = p_id where id = p_lead; end if;
  else
    delete from sl_access where user_id = p_id and product_id = any(sl_expand(p_products));
  end if;
  return sl_user_json(p_id);
end $$;

create or replace function admin_delete_teacher(p_token text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  if p_id = a then raise exception 'FORBIDDEN'; end if;
  delete from sl_users where id = p_id and role = 'teacher';
end $$;

create or replace function admin_teacher_detail(p_token text, p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  return sl_user_json(p_id) || jsonb_build_object(
    'leads', coalesce((select jsonb_agg(to_jsonb(l) order by l.created_at desc) from sl_leads l where l.user_id = p_id), '[]'),
    'bjb', coalesce((select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'title',title,'g',grade,'s',subject,'q',quarter,'updated',updated_at) order by updated_at desc) from sl_bjb where user_id = p_id), '[]'),
    'events', coalesce((select jsonb_agg(x) from (select kind, ref, at from sl_events where user_id = p_id order by at desc limit 60) x), '[]'));
end $$;

create or replace function admin_leads(p_token text, p_status text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  return coalesce((select jsonb_agg(to_jsonb(l) || jsonb_build_object('user_login', u.login, 'user_name', u.name) order by l.created_at desc)
    from sl_leads l left join sl_users u on u.id = l.user_id
    where coalesce(p_status,'') = '' or l.status = p_status), '[]');
end $$;

create or replace function admin_set_lead(p_token text, p_id bigint, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  if p_status not in ('new','paid','done','rejected') then raise exception 'BAD_INPUT'; end if;
  update sl_leads set status = p_status, note = coalesce(p_note, note),
    done_at = case when p_status = 'done' then coalesce(done_at, now()) else done_at end where id = p_id;
end $$;

create or replace function admin_delete_lead(p_token text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin delete from sl_leads where id = p_id; end $$;

create or replace function admin_products(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  return coalesce((select jsonb_agg(to_jsonb(p) order by sort, id) from sl_products p), '[]');
end $$;

create or replace function admin_set_product(p_token text, p_id text, p_patch jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  update sl_products set
    title = coalesce(nullif(p_patch->>'title',''), title),
    descr = coalesce(p_patch->>'descr', descr),
    publisher = coalesce(p_patch->>'publisher', publisher),
    price = coalesce((p_patch->>'price')::int, price),
    active = coalesce((p_patch->>'active')::boolean, active),
    sort = coalesce((p_patch->>'sort')::int, sort)
  where id = p_id;
end $$;

create or replace function admin_set_settings(p_token text, p_v jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  insert into sl_settings(k, v) values ('public', p_v) on conflict (k) do update set v = sl_settings.v || excluded.v;
end $$;

-- Сабақтарды қосу/жаңарту (бір немесе бірнеше)
create or replace function admin_upsert_lessons(p_token text, p_rows jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token); r jsonb; c int := 0;
begin
  for r in select * from jsonb_array_elements(p_rows) loop
    insert into sl_lessons(id, grade, subject, quarter, n, title, section, kind, html_path, kmzh_path, html_size, free, pk)
    values (r->>'id', (r->>'grade')::int, r->>'subject', (r->>'quarter')::int, (r->>'n')::int, r->>'title',
      coalesce(r->>'section',''), coalesce(r->>'kind','lesson'), r->>'html_path', r->>'kmzh_path', (r->>'html_size')::int,
      coalesce((r->>'free')::boolean, false), coalesce(r->>'pk',''))
    on conflict (id) do update set grade = excluded.grade, subject = excluded.subject, quarter = excluded.quarter, pk = excluded.pk,
      n = excluded.n, title = excluded.title, section = excluded.section, kind = excluded.kind,
      html_path = coalesce(excluded.html_path, sl_lessons.html_path),
      kmzh_path = coalesce(excluded.kmzh_path, sl_lessons.kmzh_path),
      html_size = coalesce(excluded.html_size, sl_lessons.html_size),
      free = case when r ? 'free' then excluded.free else sl_lessons.free end;
    c := c + 1;
  end loop;
  return c;
end $$;

create or replace function admin_set_lesson(p_token text, p_id text, p_patch jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  update sl_lessons set title = coalesce(nullif(p_patch->>'title',''), title),
    section = coalesce(p_patch->>'section', section), kind = coalesce(p_patch->>'kind', kind),
    free = coalesce((p_patch->>'free')::boolean, free), n = coalesce((p_patch->>'n')::int, n)
  where id = p_id;
end $$;

create or replace function admin_delete_lesson(p_token text, p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token); r jsonb;
begin
  delete from sl_lessons where id = p_id returning jsonb_build_object('html', html_path, 'kmzh', kmzh_path) into r;
  return r;
end $$;

create or replace function admin_add_visual(p_token text, p_row jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token); nid bigint;
begin
  insert into sl_visuals(grade, subject, quarter, lesson_id, section, title, path, mime, size, pk)
  values ((p_row->>'grade')::int, p_row->>'subject', nullif(p_row->>'quarter','')::int, nullif(p_row->>'lesson_id',''),
    coalesce(p_row->>'section',''), p_row->>'title', p_row->>'path', coalesce(p_row->>'mime','image/png'), (p_row->>'size')::int,
    coalesce(p_row->>'pk', (select pk from sl_lessons where id = nullif(p_row->>'lesson_id','')), ''))
  returning id into nid;
  return nid;
end $$;

create or replace function admin_update_visual(p_token text, p_id bigint, p_patch jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin
  update sl_visuals set title = coalesce(nullif(p_patch->>'title',''), title),
    lesson_id = case when p_patch ? 'lesson_id' then nullif(p_patch->>'lesson_id','') else lesson_id end,
    quarter = case when p_patch ? 'quarter' then nullif(p_patch->>'quarter','')::int else quarter end
  where id = p_id;
end $$;

create or replace function admin_delete_visual(p_token text, p_id bigint) returns text
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token); p text;
begin delete from sl_visuals where id = p_id returning path into p; return p; end $$;

create or replace function admin_bank_save(p_token text, p_doc jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token); nid bigint;
begin
  if (p_doc->>'id') is not null and (p_doc->>'id') <> '' then
    update sl_bank set grade = (p_doc->>'grade')::int, subject = p_doc->>'subject', quarter = (p_doc->>'quarter')::int,
      kind = p_doc->>'kind', no = nullif(p_doc->>'no','')::int, title = coalesce(p_doc->>'title',''),
      section = coalesce(p_doc->>'section',''), minutes = coalesce(nullif(p_doc->>'minutes','')::int,20), items = p_doc->'items',
      meta = coalesce(p_doc->'meta','{}')
    where id = (p_doc->>'id')::bigint returning id into nid;
  else
    insert into sl_bank(grade, subject, quarter, kind, no, title, section, minutes, items, meta)
    values ((p_doc->>'grade')::int, p_doc->>'subject', (p_doc->>'quarter')::int, p_doc->>'kind', nullif(p_doc->>'no','')::int,
      coalesce(p_doc->>'title',''), coalesce(p_doc->>'section',''), coalesce(nullif(p_doc->>'minutes','')::int,20), p_doc->'items',
      coalesce(p_doc->'meta','{}'))
    returning id into nid;
  end if;
  return nid;
end $$;

create or replace function admin_bank_delete(p_token text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a bigint := sl_admin(p_token);
begin delete from sl_bank where id = p_id; end $$;

-- ---------- құқықтар ----------
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'sl\_%' or p.proname in ('public_info','lead_create','login','logout','me',
      'change_password','my_library','bjb_list','bjb_get','bjb_save','bjb_delete') or p.proname like 'admin\_%') loop
    execute format('revoke all on function %s from public', f.sig);
    begin execute format('revoke all on function %s from anon, authenticated', f.sig); exception when undefined_object then null; end;
    if f.proname not like 'sl\_%' then
      begin execute format('grant execute on function %s to anon, authenticated', f.sig); exception when undefined_object then null; end;
    end if;
  end loop;
end $$;
-- Edge Function service_role арқылы тексереді
do $$ begin
  execute 'grant execute on function sl_file_check(text, text, text) to service_role';
exception when undefined_object then null; end $$;
