alter table staff add column if not exists passphrase_hash text not null default '';
alter table staff add column if not exists passphrase_salt text not null default '';
alter table staff add column if not exists passphrase_version integer not null default 0;
alter table staff add column if not exists invite_code text not null default '';

create table if not exists managers (
  id text primary key,
  stage text not null,
  email text not null,
  full_name text not null,
  passphrase_hash text not null,
  passphrase_salt text not null,
  created_at timestamptz not null default now(),
  unique (stage, email)
);

create table if not exists audit_events (
  id text primary key,
  stage text not null,
  manager_id text not null,
  manager_email text not null,
  action text not null,
  target text not null default '',
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists audit_events_stage_idx on audit_events (stage, created_at desc);
