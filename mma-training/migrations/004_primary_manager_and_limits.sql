alter table managers add column if not exists is_primary boolean not null default false;

insert into managers (id, stage, email, full_name, passphrase_hash, passphrase_salt, is_primary)
select 'mgr-alvin-singh', 'production', 'pm2@mmedicalarts.com', 'Alvin Singh', '', '', true
where not exists (
  select 1 from managers where stage = 'production' and email = 'pm2@mmedicalarts.com'
);

create table if not exists rate_limits (
  bucket text not null,
  at timestamptz not null default now()
);

create index if not exists rate_limits_bucket_idx on rate_limits (bucket, at);
