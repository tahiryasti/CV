create table accounts (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table sessions (
  token_hash text primary key,
  account_id text not null references accounts (id),
  expires_at timestamptz not null
);

create index sessions_account on sessions (account_id);

create table businesses (
  id text primary key,
  account_id text not null unique references accounts (id),
  name text not null,
  slug text not null unique,
  tagline text not null default '',
  about text not null default '',
  phone text not null default '',
  address text not null default '',
  slot_minutes integer not null default 30 check (slot_minutes in (15, 20, 30, 45, 60)),
  auto_confirm boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table services (
  id text primary key,
  business_id text not null references businesses (id),
  name text not null,
  duration_minutes integer not null check (duration_minutes between 10 and 480),
  price_label text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0
);

create index services_business on services (business_id, sort_order);

create table weekly_hours (
  business_id text not null references businesses (id),
  weekday integer not null check (weekday between 0 and 6),
  start_minute integer not null check (start_minute between 0 and 1439),
  end_minute integer not null check (end_minute between 1 and 1440),
  primary key (business_id, weekday),
  check (start_minute < end_minute)
);

create table day_offs (
  business_id text not null references businesses (id),
  day text not null check (day ~ '^\d{4}-\d{2}-\d{2}$'),
  primary key (business_id, day)
);

create table bookings (
  id text primary key,
  business_id text not null references businesses (id),
  service_id text not null references services (id),
  guest_name text not null,
  guest_phone text not null,
  guest_note text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled', 'done')),
  manage_token_hash text not null unique,
  created_at timestamptz not null default now(),
  check (starts_at < ends_at)
);

create index bookings_business_starts on bookings (business_id, starts_at);
create index bookings_business_created on bookings (business_id, created_at);

create table rate_counters (
  bucket text primary key check (
    char_length(bucket) <= 80
    and bucket ~ '^(login|signup|book):(anon|[ac]:[0-9]{1,3})$'
  ),
  window_start timestamptz not null,
  hits integer not null check (hits >= 0 and hits <= 1000)
);

create table app_settings (
  key text primary key,
  value text not null
);

insert into accounts (id, email, password_hash) values (
  '00000000-0000-4000-8000-000000000001',
  'ornek@musait.invalid',
  'locked'
);

insert into businesses (
  id, account_id, name, slug, tagline, about, phone, address, slot_minutes, auto_confirm, is_demo
) values (
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000001',
  'Kıyı Atölye',
  'ornek-atolye',
  'Örnek sayfa. Gerçek bir işletme değil.',
  $about$Bu sayfa Müsait'in örnek randevu defteridir. Bir saat seçip akışa bakabilirsin. Kayıtlar örnek veridir ve bir gün içinde silinir.$about$,
  '',
  'İstanbul',
  30,
  true,
  true
);

insert into services (id, business_id, name, duration_minutes, price_label, sort_order) values
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002', 'Danışmanlık', 45, 'Ücretsiz ön görüşme', 0),
  ('00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000002', 'Proje bakışı', 30, '1.500 TL', 1),
  ('00000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000002', 'Atölye', 90, '2.500 TL', 2);

insert into weekly_hours (business_id, weekday, start_minute, end_minute) values
  ('00000000-0000-4000-8000-000000000002', 1, 540, 1080),
  ('00000000-0000-4000-8000-000000000002', 2, 540, 1080),
  ('00000000-0000-4000-8000-000000000002', 3, 540, 1080),
  ('00000000-0000-4000-8000-000000000002', 4, 540, 1080),
  ('00000000-0000-4000-8000-000000000002', 5, 540, 1080),
  ('00000000-0000-4000-8000-000000000002', 6, 600, 960);
