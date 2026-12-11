-- Banc bi : base de données du vote (identification par numéro de téléphone)
-- À coller en entier dans Supabase > Éditeur SQL > Courir

drop table if exists public.votes cascade;

create table public.votes (
  phone_key text primary key,       -- numéro normalisé à 9 chiffres (ex. 771234567) : un numéro = un vote
  device_id text not null unique,   -- identifiant de l'appareil (téléphone) : un appareil = un vote
  choice text not null check (choice in ('pape', 'diagne')),
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  is_open boolean not null default true
);
insert into public.settings (id, is_open) values (1, true) on conflict (id) do nothing;

-- Personne ne peut lire ni écrire directement dans les tables : tout passe par les fonctions ci-dessous
alter table public.votes enable row level security;
alter table public.settings enable row level security;
revoke all on public.votes from anon, authenticated;
revoke all on public.settings from anon, authenticated;

-- Enregistre le vote pour un numéro de téléphone sénégalais (1 seul vote par numéro ET par appareil)
create or replace function public.cast_vote(p_phone text, p_choice text, p_device text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_open boolean;
  v_digits text;
begin
  v_digits := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  if v_digits like '00221%' then v_digits := substr(v_digits, 6);
  elsif v_digits like '221%' and length(v_digits) = 12 then v_digits := substr(v_digits, 4);
  end if;
  if v_digits !~ '^7[05678][0-9]{7}$' then
    raise exception 'invalid_phone';
  end if;
  select is_open into v_open from settings where id = 1;
  if not v_open then
    raise exception 'closed';
  end if;
  if p_choice not in ('pape', 'diagne') then
    raise exception 'invalid_choice';
  end if;
  if p_device is null or length(p_device) < 16 or length(p_device) > 80 then
    raise exception 'invalid_device';
  end if;
  if exists (select 1 from votes where phone_key = v_digits) then
    raise exception 'already_voted';
  end if;
  if exists (select 1 from votes where device_id = p_device) then
    raise exception 'device_already_voted';
  end if;
  begin
    insert into votes (phone_key, device_id, choice) values (v_digits, p_device, p_choice);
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

grant execute on function public.cast_vote(text, text, text) to anon, authenticated;
grant execute on function public.get_results() to anon, authenticated;
