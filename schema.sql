-- Banc bi : base de données du vote
-- À coller en entier dans Supabase > SQL Editor > Run

create table if not exists public.votes (
  email_key text primary key,       -- email normalisé : empêche de voter 2 fois avec des alias (a.b@gmail, ab+1@gmail...)
  choice text not null check (choice in ('pape', 'diagne')),
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  is_open boolean not null default true
);
insert into public.settings (id, is_open) values (1, true) on conflict (id) do nothing;

-- Personne ne peut lire ni écrire directement dans les votes : tout passe par les fonctions ci-dessous
alter table public.votes enable row level security;
alter table public.settings enable row level security;
revoke all on public.votes from anon, authenticated;
revoke all on public.settings from anon, authenticated;

-- Normalise un email (minuscules, retire les points et le +tag de Gmail)
create or replace function public.normalize_email(e text) returns text
language plpgsql immutable as $$
declare
  local_part text; domain_part text;
begin
  e := lower(trim(e));
  local_part := split_part(e, '@', 1);
  domain_part := split_part(e, '@', 2);
  local_part := split_part(local_part, '+', 1);
  if domain_part in ('gmail.com', 'googlemail.com') then
    local_part := replace(local_part, '.', '');
    domain_part := 'gmail.com';
  end if;
  return local_part || '@' || domain_part;
end $$;

-- Enregistre le vote pour un email (1 seul vote par email, sans code de vérification)
create or replace function public.cast_vote(p_email text, p_choice text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_open boolean;
  v_key text;
  v_domain text;
begin
  p_email := lower(trim(coalesce(p_email, '')));
  if p_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' or length(p_email) > 120 then
    raise exception 'invalid_email';
  end if;
  v_domain := split_part(p_email, '@', 2);
  -- emails jetables les plus courants
  if v_domain in ('mailinator.com','yopmail.com','guerrillamail.com','10minutemail.com','tempmail.com',
                  'temp-mail.org','trashmail.com','sharklasers.com','getnada.com','dispostable.com',
                  'maildrop.cc','throwawaymail.com','fakeinbox.com','mailnesia.com') then
    raise exception 'disposable_email';
  end if;
  select is_open into v_open from settings where id = 1;
  if not v_open then
    raise exception 'closed';
  end if;
  if p_choice not in ('pape', 'diagne') then
    raise exception 'invalid_choice';
  end if;
  v_key := normalize_email(p_email);
  begin
    insert into votes (email_key, choice) values (v_key, p_choice);
  exception when unique_violation then
    raise exception 'already_voted';
  end;
  return 'ok';
end $$;

-- Résultats publics (totaux seulement, jamais qui a voté quoi)
create or replace function public.get_results() returns json
language sql security definer set search_path = public as $$
  select json_build_object(
    'pape',   (select count(*) from votes where choice = 'pape'),
    'diagne', (select count(*) from votes where choice = 'diagne'),
    'open',   (select is_open from settings where id = 1)
  );
$$;

grant execute on function public.cast_vote(text, text) to anon, authenticated;
grant execute on function public.get_results() to anon, authenticated;
