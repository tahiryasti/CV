create table accounts (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  name text not null,
  created_at timestamptz not null default now()
);

create table sessions (
  token_hash text primary key,
  account_id text not null references accounts (id),
  expires_at timestamptz not null
);

create table quotes (
  id text primary key,
  account_id text not null references accounts (id),
  public_id text not null unique,
  title text not null,
  client_name text not null,
  note text not null default '',
  valid_until date,
  status text not null default 'sent' check (status in ('sent', 'accepted', 'declined')),
  accepted_name text not null default '',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index quotes_account_created on quotes (account_id, created_at desc);

create table quote_lines (
  id text primary key,
  quote_id text not null references quotes (id) on delete cascade,
  label text not null,
  amount_kurus integer not null check (amount_kurus >= 0 and amount_kurus <= 100000000),
  sort_order integer not null check (sort_order >= 0 and sort_order < 8)
);

create table rate_counters (
  bucket text primary key check (
    char_length(bucket) <= 80
    and bucket ~ '^(login|signup|act):(anon|[ac]:[0-9]{1,3})$'
  ),
  window_start timestamptz not null,
  hits integer not null check (hits >= 0 and hits <= 1000)
);

create table app_settings (
  key text primary key,
  value text not null
);
