create table if not exists staff (
  id text primary key,
  stage text not null,
  full_name text not null,
  email text not null,
  office text not null,
  role text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (stage, email)
);

create table if not exists attempts (
  id text primary key,
  staff_id text not null references staff (id) on delete cascade,
  module_id integer not null,
  score_percent numeric(5,1) not null,
  correct_count integer not null,
  total_count integer not null,
  passed boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists attempts_staff_module_idx on attempts (staff_id, module_id);

create table if not exists attestations (
  staff_id text not null references staff (id) on delete cascade,
  module_id integer not null,
  signed_name text not null,
  signed_at timestamptz not null,
  signed_at_et text not null,
  best_score numeric(5,1) not null,
  primary key (staff_id, module_id)
);

create table if not exists reflections (
  staff_id text not null references staff (id) on delete cascade,
  module_id integer not null,
  prompt_id text not null,
  body text not null,
  updated_at timestamptz not null default now(),
  primary key (staff_id, module_id, prompt_id)
);

create table if not exists module_feedback (
  staff_id text not null references staff (id) on delete cascade,
  module_id integer not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  primary key (staff_id, module_id)
);

create table if not exists hep_b_elections (
  staff_id text primary key references staff (id) on delete cascade,
  election text not null,
  already_dates text not null default '',
  signed_name text not null,
  signed_at timestamptz not null,
  signed_at_et text not null
);

create table if not exists external_records (
  staff_id text not null references staff (id) on delete cascade,
  requirement_id text not null,
  on_file boolean not null default false,
  completed_on text not null default '',
  expires_on text not null default '',
  verified_by text not null default '',
  primary key (staff_id, requirement_id)
);

create table if not exists app_kv (
  name text primary key,
  value text not null
);
