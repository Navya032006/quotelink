create table quotes (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  title text not null,
  scope text not null default '',
  items jsonb not null default '[]',
  advance_percent int not null default 0,
  valid_until date not null,
  terms text not null default '',
  status text not null default 'draft',
  viewed_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);
alter table quotes enable row level security;
