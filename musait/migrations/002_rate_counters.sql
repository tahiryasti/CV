drop table if exists rate_hits;

create table if not exists rate_counters (
  bucket text primary key check (
    char_length(bucket) <= 80
    and bucket ~ '^(login|signup|book):(anon|[ac]:[0-9]{1,3})$'
  ),
  window_start timestamptz not null,
  hits integer not null check (hits >= 0 and hits <= 1000)
);

create table if not exists app_settings (
  key text primary key,
  value text not null
);
