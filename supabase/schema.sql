-- =====================================================================
--  Comunidad Wargames · Base de datos para Supabase (compartida)
--  Este archivo sirve para la web de Comunidad Wargames y la de Eternal Reapers,
--  en el MISMO proyecto de Supabase que ya usa tu launcher de Vercel.
--  No toca las tablas del launcher (app_state y profiles): solo agrega tablas nuevas.
--  Las dos webs comparten las cuentas de usuario y el chat; el resto de datos
--  se separa con la columna "sitio" ('wg' = Comunidad Wargames, 'er' = Eternal Reapers).
--  Cómo usarlo: en Supabase abre "SQL Editor" > "New query", pega TODO
--  este archivo y pulsa "Run". Se puede ejecutar más de una vez.
-- =====================================================================

-- 0) Si ya ejecutaste una versión anterior de este archivo: agrega la columna "sitio"
do $$ begin
  if to_regclass('public.contenido') is not null and not exists (select 1 from information_schema.columns where table_schema='public' and table_name='contenido' and column_name='sitio') then
    alter table public.contenido add column sitio text not null default 'wg';
    alter table public.contenido drop constraint if exists contenido_pkey;
    alter table public.contenido add primary key (sitio, id);
  end if;
  if to_regclass('public.ajustes') is not null and not exists (select 1 from information_schema.columns where table_schema='public' and table_name='ajustes' and column_name='sitio') then
    alter table public.ajustes add column sitio text not null default 'wg';
    alter table public.ajustes drop constraint if exists ajustes_pkey;
    alter table public.ajustes add primary key (sitio, clave);
  end if;
  if to_regclass('public.registros') is not null and not exists (select 1 from information_schema.columns where table_schema='public' and table_name='registros' and column_name='sitio') then
    alter table public.registros add column sitio text not null default 'wg';
    alter table public.registros drop constraint if exists registros_pkey;
    alter table public.registros add primary key (sitio, col, id);
  end if;
end $$;

-- 1) Perfiles de usuario (se crean solos al registrarse)
create table if not exists public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null default 'Jugador' check (char_length(nombre) between 1 and 32),
  rol text not null default 'miembro' check (rol in ('miembro', 'admin')),
  creado timestamptz not null default now()
);

create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre)
  values (new.id, coalesce(nullif(left(new.raw_user_meta_data->>'nombre', 32), ''), nullif(left(new.raw_user_meta_data->>'full_name', 32), ''),
                          nullif(left(new.raw_user_meta_data->>'name', 32), ''), nullif(left(split_part(coalesce(new.email, ''), '@', 1), 32), ''), 'Jugador'))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists al_registrarse on auth.users;
create trigger al_registrarse after insert on auth.users
  for each row execute function public.crear_perfil();

-- ¿El usuario actual es administrador?
create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'admin');
$$;

-- 2) Contenido de la web (addons, weakauras, guías, episodios, grupos, blog)
create table if not exists public.contenido (
  sitio text not null default 'wg',
  id text not null,
  tipo text not null,
  estado text not null default 'borrador' check (estado in ('publicado', 'borrador')),
  datos jsonb not null default '{}'::jsonb,
  actualizado timestamptz not null default now(),
  primary key (sitio, id)
);

alter table public.contenido drop constraint if exists contenido_tipo_check;
alter table public.contenido add constraint contenido_tipo_check
  check (tipo in ('addon', 'weakaura', 'guia', 'episodio', 'grupo', 'post', 'evento', 'miembro', 'juego'));

-- 3) Ajustes del sitio (textos de portada, redes sociales…)
create table if not exists public.ajustes (
  sitio text not null default 'wg',
  clave text not null,
  datos jsonb not null default '{}'::jsonb,
  primary key (sitio, clave)
);

-- 4) Mensajes de La Taberna (chat)
create table if not exists public.mensajes (
  id uuid primary key default gen_random_uuid(),
  canal text not null check (canal in ('general', 'wow', 'hots', 'cs2', 'pathwatch')),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 32),
  texto text not null check (char_length(texto) between 1 and 500),
  creado timestamptz not null default now()
);
create index if not exists mensajes_canal_creado on public.mensajes (canal, creado desc);

-- 5) Reglas de seguridad (RLS): quién puede leer y escribir
alter table public.perfiles  enable row level security;
alter table public.contenido enable row level security;
alter table public.ajustes   enable row level security;
alter table public.mensajes  enable row level security;

drop policy if exists "perfiles visibles" on public.perfiles;
create policy "perfiles visibles" on public.perfiles for select using (true);
drop policy if exists "cambiar mi nombre" on public.perfiles;
create policy "cambiar mi nombre" on public.perfiles for update using (auth.uid() = id)
  with check (auth.uid() = id and rol = (select p.rol from public.perfiles p where p.id = auth.uid()));

drop policy if exists "admin cambia roles" on public.perfiles;
create policy "admin cambia roles" on public.perfiles for update using (public.es_admin()) with check (public.es_admin());

drop policy if exists "ver publicado" on public.contenido;
create policy "ver publicado" on public.contenido for select using (estado = 'publicado' or public.es_admin());
drop policy if exists "admin gestiona contenido" on public.contenido;
create policy "admin gestiona contenido" on public.contenido for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists "ver ajustes" on public.ajustes;
create policy "ver ajustes" on public.ajustes for select using (true);
drop policy if exists "admin gestiona ajustes" on public.ajustes;
create policy "admin gestiona ajustes" on public.ajustes for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists "leer chat" on public.mensajes;
create policy "leer chat" on public.mensajes for select using (true);
drop policy if exists "escribir chat" on public.mensajes;
create policy "escribir chat" on public.mensajes for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "borrar mensaje" on public.mensajes;
create policy "borrar mensaje" on public.mensajes for delete using (auth.uid() = user_id or public.es_admin());

-- 6) Tiempo real: avisar a la web cuando algo cambia
alter table public.mensajes replica identity full;
do $$ begin
  begin alter publication supabase_realtime add table public.contenido; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.ajustes;   exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.mensajes;  exception when duplicate_object then null; end;
end $$;

-- 7) Almacenamiento de imágenes (portadas que subes desde el Panel)
insert into storage.buckets (id, name, public) values ('media', 'media', true)
  on conflict (id) do nothing;
drop policy if exists "ver media" on storage.objects;
create policy "ver media" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "admin sube media" on storage.objects;
create policy "admin sube media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.es_admin());
drop policy if exists "admin borra media" on storage.objects;
create policy "admin borra media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.es_admin());

-- 8) Comunidad: votos, inscripciones, perfiles, postulaciones, comentarios, galería, ajustes privados
--    Una tabla genérica: cada fila es (colección, id) con sus datos en JSON.
create table if not exists public.registros (
  sitio text not null default 'wg',
  col text not null,
  id text not null,
  owner uuid default auth.uid() references auth.users(id) on delete cascade,
  datos jsonb not null default '{}'::jsonb,
  creado timestamptz not null default now(),
  primary key (sitio, col, id)
);
create index if not exists registros_col_creado on public.registros (sitio, col, creado desc);
alter table public.registros enable row level security;
alter table public.registros replica identity full;

drop policy if exists "leer registros" on public.registros;
create policy "leer registros" on public.registros for select using (
  col in ('votos', 'asistencia', 'perfiles', 'comentarios', 'galeria', 'datos')
  or (col in ('postulaciones', 'envios') and (owner = auth.uid() or public.es_admin()))
  or (col = 'privado' and public.es_admin())
);
drop policy if exists "crear registros" on public.registros;
create policy "crear registros" on public.registros for insert to authenticated with check (
  (col in ('votos', 'asistencia', 'perfiles') and owner = auth.uid() and id = auth.uid()::text)
  or (col = 'postulaciones' and owner = auth.uid() and id = auth.uid()::text and datos->>'estado' = 'pendiente')
  or (col in ('comentarios', 'envios') and owner = auth.uid() and char_length(datos::text) < 4000)
  or (col in ('galeria', 'privado', 'datos') and public.es_admin())
);
drop policy if exists "editar registros" on public.registros;
create policy "editar registros" on public.registros for update to authenticated using (
  (owner = auth.uid() and col in ('votos', 'asistencia', 'perfiles', 'postulaciones')) or public.es_admin()
) with check (
  (owner = auth.uid() and col in ('votos', 'asistencia', 'perfiles'))
  or (owner = auth.uid() and col = 'postulaciones' and datos->>'estado' = 'pendiente')
  or public.es_admin()
);
drop policy if exists "borrar registros" on public.registros;
create policy "borrar registros" on public.registros for delete to authenticated using (owner = auth.uid() or public.es_admin());

do $$ begin
  begin alter publication supabase_realtime add table public.registros; exception when duplicate_object then null; end;
end $$;

-- 9) Contador de visitas (lo puede sumar cualquier visitante, una vez por sesión)
create table if not exists public.contador (clave text primary key, valor bigint not null default 0);
alter table public.contador enable row level security;
drop policy if exists "ver contador" on public.contador;
create policy "ver contador" on public.contador for select using (true);
insert into public.contador (clave, valor) values ('visitas', 0), ('visitas-er', 0) on conflict (clave) do nothing;
drop function if exists public.registrar_visita();
create or replace function public.registrar_visita(p_clave text default 'visitas') returns bigint
language sql security definer set search_path = public as $$
  update public.contador set valor = valor + 1 where clave = p_clave and p_clave in ('visitas', 'visitas-er') returning valor;
$$;
grant execute on function public.registrar_visita(text) to anon, authenticated;

-- 10) Miembros pueden subir avatares y capturas para la galería
drop policy if exists "miembros suben avatares y galeria" on storage.objects;
create policy "miembros suben avatares y galeria" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] in ('avatares', 'galeria'));

-- 11) Sincronización automática del roster (programa WG Sync)
--     El programa envía el roster con la clave que generas en la web de Comunidad Wargames
--     (Panel → En vivo y Discord). La misma clave sirve para las dos webs.
--     sitio 'wg': actualiza el grupo indicado de la web de Comunidad Wargames.
--     sitio 'er': guarda el roster de la web de Eternal Reapers.
drop function if exists public.sincronizar_roster(text, text, jsonb, text);
create or replace function public.sincronizar_roster(clave text, grupo text, lista jsonb, gremio text default null, sitio text default 'wg')
returns integer language plpgsql security definer set search_path = public as $$
declare valida boolean; filas int; ahora bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  select exists (
    select 1 from public.registros r
    where r.sitio = 'wg' and r.col = 'privado' and r.id = 'sync' and length(coalesce(clave, '')) >= 24 and r.datos->>'clave' = clave
  ) into valida;
  if not valida then raise exception 'Clave de sincronizacion invalida'; end if;
  if jsonb_typeof(lista) <> 'array' or jsonb_array_length(lista) > 1000 then raise exception 'Roster invalido'; end if;
  if sitio = 'er' then
    insert into public.registros (sitio, col, id, owner, datos)
    values ('er', 'datos', 'roster', null, jsonb_build_object('lista', lista, 'ts', ahora, 'gremio', left(coalesce(gremio, ''), 40), 'fuente', 'WG Sync'))
    on conflict on constraint registros_pkey do update set datos = excluded.datos, creado = now();
    return jsonb_array_length(lista);
  end if;
  update public.contenido c
     set datos = c.datos || jsonb_build_object('rosterFull', lista, 'miembros', jsonb_array_length(lista),
                 'rosterTs', ahora, 'rosterGuild', left(coalesce(gremio, ''), 40)),
         actualizado = now()
   where c.sitio = 'wg' and c.id = grupo and c.tipo = 'grupo';
  get diagnostics filas = row_count;
  if filas = 0 then raise exception 'No existe ese grupo en la web'; end if;
  return jsonb_array_length(lista);
end $$;
revoke all on function public.sincronizar_roster(text, text, jsonb, text, text) from public;
grant execute on function public.sincronizar_roster(text, text, jsonb, text, text) to anon, authenticated;

-- 11b) Banco de hermandad (WG Sync lo lee del addon WG Roster al abrir el banco en el juego)
--      Se guarda como el registro ('er', 'datos', 'banco') que muestra la web de Eternal Reapers.
create or replace function public.sincronizar_banco(clave text, banco jsonb, gremio text default null, sitio text default 'er')
returns integer language plpgsql security definer set search_path = public as $$
declare valida boolean; distintos int;
begin
  select exists (
    select 1 from public.registros r
    where r.sitio = 'wg' and r.col = 'privado' and r.id = 'sync' and length(coalesce(clave, '')) >= 24 and r.datos->>'clave' = clave
  ) into valida;
  if not valida then raise exception 'Clave de sincronizacion invalida'; end if;
  if sitio <> 'er' then raise exception 'El banco solo se guarda en la web de Eternal Reapers'; end if;
  if jsonb_typeof(banco) <> 'object' or jsonb_typeof(banco->'pestanas') <> 'array' or octet_length(banco::text) > 400000 then
    raise exception 'Banco invalido';
  end if;
  select coalesce(sum(jsonb_array_length(coalesce(t->'items', '[]'::jsonb))), 0) into distintos
    from jsonb_array_elements(banco->'pestanas') t;
  insert into public.registros (sitio, col, id, owner, datos)
  values ('er', 'datos', 'banco', null, banco || jsonb_build_object('ts', (extract(epoch from now()) * 1000)::bigint, 'gremio', left(coalesce(gremio, ''), 40), 'fuente', 'WG Sync'))
  on conflict on constraint registros_pkey do update set datos = excluded.datos, creado = now();
  return distintos;
end $$;
revoke all on function public.sincronizar_banco(text, jsonb, text, text) from public;
grant execute on function public.sincronizar_banco(text, jsonb, text, text) to anon, authenticated;

-- 12) Cuentas que ya existían en tu proyecto (las del launcher): les crea su perfil
insert into public.perfiles (id, nombre)
select u.id, coalesce(nullif(left(u.raw_user_meta_data->>'nombre', 32), ''), nullif(left(u.raw_user_meta_data->>'full_name', 32), ''), nullif(left(u.raw_user_meta_data->>'name', 32), ''), nullif(left(split_part(coalesce(u.email, ''), '@', 1), 32), ''), 'Jugador')
from auth.users u
on conflict (id) do nothing;

-- =====================================================================
--  ÚLTIMO PASO (después de crear tu cuenta en la web):
--  conviértete en administrador. Cambia el correo por el tuyo y ejecuta:
--
--    update public.perfiles set rol = 'admin'
--    where id = (select id from auth.users where email = 'TU_CORREO_AQUI');
-- =====================================================================
