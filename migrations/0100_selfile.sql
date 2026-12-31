-- The court's blank forms, uploaded once by the office. One of each kind.
create table court_form (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  form text not null,
  sha256 text not null,
  file_id text not null,
  practice integer not null default 0,
  checked_at text not null,
  checked_by text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id, form)
);

create table job (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  lang text not null default 'en',
  code_hash text,
  tries integer not null default 0,
  closed_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index job_workspace on job (workspace_id, created_at);

-- The record. Lines are added and never changed. They go only when the whole job goes.
create table entry (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  job_id text not null references job(id) on delete cascade,
  seq integer not null,
  at text not null,
  kind text not null check (kind in ('answer', 'asked', 'seen', 'with', 'without', 'readback')),
  keyboard text not null check (keyboard in ('customer', 'office', 'link')),
  by text not null,
  question text,
  shown text,
  answer text,
  said text not null,
  prev text not null,
  hash text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (job_id, seq)
);
create trigger entry_is_not_changed before update on entry begin
  select raise(abort, 'A line in the record is never changed');
end;
create trigger entry_is_not_removed before delete on entry
when exists (select 1 from job where id = old.job_id) and exists (select 1 from organization where id = old.workspace_id) begin
  select raise(abort, 'A line in the record is never removed');
end;
