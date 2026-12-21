-- Uruchom ten skrypt raz w Supabase: SQL Editor -> New query -> Run.
-- Tabele mają włączone RLS bez polityk publicznych, dzięki czemu tylko serwer
-- (używający tajnego klucza SUPABASE_SERVICE_ROLE_KEY) ma dostęp do kont i haseł.

create table if not exists public.game_accounts (
  username_lower text primary key,
  username text not null,
  password_hash text not null,
  is_admin boolean not null default false,
  banned boolean not null default false,
  player_id text not null,
  save jsonb,
  created_at bigint not null,
  updated_at bigint not null,
  last_login_at bigint not null
);

create table if not exists public.game_server_config (
  id text primary key,
  announcement text not null default '',
  double_coins_event boolean not null default false,
  skin_drop_multiplier double precision not null default 1,
  maintenance_mode boolean not null default false,
  updated_at bigint not null default 0
);

alter table public.game_accounts enable row level security;
alter table public.game_server_config enable row level security;

-- Brak polityk dla ról anon/authenticated = pełna blokada dostępu z przeglądarki.
-- Backend (server.ts) łączy się wyłącznie przez SUPABASE_SERVICE_ROLE_KEY (service_role / sb_secret_...).
grant all privileges on table public.game_accounts to service_role;
grant all privileges on table public.game_server_config to service_role;
