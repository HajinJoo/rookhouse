create table if not exists club_state (id integer primary key, version integer not null default 0, data jsonb not null default '{"users":{},"games":{},"challenges":{}}');
insert into club_state(id) values(1) on conflict do nothing;
alter table club_state enable row level security;
revoke all on club_state from anon, authenticated;
