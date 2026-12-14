-- Per-user inventory. user_id is the Better Auth user id from the server session.
-- Every query in account.functions.ts filters on it and rejects foreign rows.

create table if not exists cards (
  id text primary key,
  user_id text not null,
  code text not null,
  name text not null,
  set_name text not null default '',
  number text not null default '',
  grade text not null default '',
  cost double precision not null default 0,
  ask double precision not null default 0,
  floor double precision not null default 0,
  notes text not null default '',
  sold boolean not null default false,
  sold_at double precision,
  sale_price double precision,
  payment text,
  buyer_note text not null default '',
  disposition text,
  photo_id text,
  created_at double precision not null,
  updated_at double precision not null
);

create index if not exists cards_user_id_idx on cards (user_id);

create table if not exists card_photos (
  id text primary key,
  user_id text not null,
  card_id text not null,
  jpeg text not null,
  updated_at double precision not null
);

create index if not exists card_photos_user_id_idx on card_photos (user_id);

create table if not exists sales (
  id text primary key,
  user_id text not null,
  at double precision not null,
  payment text not null,
  buyer_note text not null default '',
  total double precision not null,
  lines text not null
);

create index if not exists sales_user_id_idx on sales (user_id);

create table if not exists trades (
  id text primary key,
  user_id text not null,
  at double precision not null,
  cash double precision not null,
  given_ids text not null,
  received_ids text not null
);

create index if not exists trades_user_id_idx on trades (user_id);
