-- =====================================================================
-- Rusticidade Hostel - Etapa 1: banco de dados (Supabase / PostgreSQL)
-- Cole este arquivo inteiro no SQL Editor do Supabase e execute.
-- Pode ser executado de novo sem erro (é idempotente).
-- =====================================================================

set search_path = public, extensions;

create extension if not exists pgcrypto   with schema extensions;
create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------
-- 1. TABELAS
-- ---------------------------------------------------------------------

-- 1.1 Perfis (ligados ao Supabase Auth)
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  nome_completo text not null,
  email         text not null,
  whatsapp      text,
  cpf           text not null unique check (cpf ~ '^[0-9]{11}$'),
  role          text not null default 'user' check (role in ('user', 'admin')),
  criado_em     timestamptz not null default now()
);

-- 1.2 Autorizações administrativas (CPFs da família + código secreto)
--     O código nunca é guardado em texto puro, só o hash (bcrypt).
create table if not exists public.admin_autorizacoes (
  id          uuid primary key default gen_random_uuid(),
  cpf         text not null unique check (cpf ~ '^[0-9]{11}$'),
  nome        text,
  codigo_hash text not null,
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now()
);

-- Controle de tentativas erradas do código (limite: 5 a cada 15 minutos)
create table if not exists public.admin_tentativas (
  id         bigint generated always as identity primary key,
  usuario_id uuid not null,
  em         timestamptz not null default now()
);
create index if not exists admin_tentativas_idx on public.admin_tentativas (usuario_id, em);

-- 1.3 Quartos
create table if not exists public.quartos (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null,
  descricao  text not null default '',
  capacidade int  not null check (capacidade > 0),
  diaria     numeric(10,2) not null check (diaria >= 0),
  fotos      text[] not null default '{}',
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);

-- 1.4 Reservas
create table if not exists public.reservas (
  id              uuid primary key default gen_random_uuid(),
  quarto_id       uuid not null references public.quartos(id) on delete restrict,
  usuario_id      uuid references public.profiles(id) on delete set null,
  check_in        date not null,
  check_out       date not null,
  hospedes        int  not null default 1 check (hospedes >= 1),
  valor_total     numeric(10,2) not null default 0 check (valor_total >= 0),
  forma_pagamento text check (forma_pagamento in ('pix','credito','debito','boleto','balcao')),
  transacao_id    text,
  status          text not null default 'aguardando_pagamento'
                  check (status in ('aguardando_pagamento','confirmada','cancelada','bloqueio_manual')),
  expira_em       timestamptz,          -- só vale para aguardando_pagamento
  pagamento_dados jsonb,                -- QR Pix, boleto etc. (para reabrir a tela de pagamento)
  observacao      text,
  criado_em       timestamptz not null default now(),
  constraint reservas_datas_ok check (check_out > check_in),
  -- Rede de segurança: nunca duas reservas confirmadas/bloqueadas no mesmo quarto e período
  constraint reservas_sem_sobreposicao exclude using gist (
    quarto_id with =,
    daterange(check_in, check_out) with &&
  ) where (status in ('confirmada','bloqueio_manual'))
);
create index if not exists reservas_quarto_idx  on public.reservas (quarto_id, check_in);
create index if not exists reservas_usuario_idx on public.reservas (usuario_id);

-- 1.5 Configurações do site (uma única linha)
create table if not exists public.configuracoes_site (
  id               int primary key default 1 check (id = 1),
  nome_hostel      text   not null default 'Rusticidade Hostel',
  carrossel_fotos  text[] not null default '{}',
  frases_destaque  text[] not null default array['Acolhimento de família, do jeito que você merece.'],
  comodidades      text[] not null default array['Cozinha compartilhada','Jardim','Wi-Fi grátis','Bicicletas grátis'],
  whatsapp         text   not null default ''
);
insert into public.configuracoes_site (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 2. FUNÇÕES
-- ---------------------------------------------------------------------

-- Cria o perfil automaticamente quando alguém se cadastra. O papel é SEMPRE 'user'.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nome_completo, email, whatsapp, cpf)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'nome_completo'), ''), 'Hóspede'),
    new.email,
    regexp_replace(coalesce(new.raw_user_meta_data->>'whatsapp', ''), '\D', '', 'g'),
    regexp_replace(coalesce(new.raw_user_meta_data->>'cpf', ''), '\D', '', 'g')
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Impede que um usuário altere o próprio papel (role) ou CPF pela API.
create or replace function public.proteger_profile()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and coalesce(current_setting('app.permitir_role', true), '') <> '1' then
    if new.role is distinct from old.role
       or new.cpf is distinct from old.cpf
       or new.id  is distinct from old.id then
      raise exception 'Alteração não permitida.';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists proteger_profile_trg on public.profiles;
create trigger proteger_profile_trg
  before update on public.profiles for each row execute function public.proteger_profile();

-- É administrador? (papel admin E CPF ainda ativo na lista de autorizações)
create or replace function public.eh_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.profiles p
    join public.admin_autorizacoes a on a.cpf = p.cpf and a.ativo
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- Valida CPF + código secreto e, se estiver tudo certo, torna a conta administradora.
create or replace function public.ativar_admin(p_cpf text, p_codigo text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare
  v_cpf text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
  v_ok  boolean;
begin
  if auth.uid() is null then
    raise exception 'Faça login primeiro.';
  end if;

  if (select count(*) from admin_tentativas
       where usuario_id = auth.uid() and em > now() - interval '15 minutes') >= 5 then
    raise exception 'Muitas tentativas. Aguarde 15 minutos.';
  end if;

  select exists (
    select 1
    from admin_autorizacoes a
    join profiles p on p.cpf = a.cpf
    where p.id = auth.uid()
      and a.cpf = v_cpf
      and a.ativo
      and a.codigo_hash = crypt(coalesce(p_codigo, ''), a.codigo_hash)
  ) into v_ok;

  if not v_ok then
    insert into admin_tentativas (usuario_id) values (auth.uid());
    return false;
  end if;

  delete from admin_tentativas where usuario_id = auth.uid();
  perform set_config('app.permitir_role', '1', true);
  update profiles set role = 'admin' where id = auth.uid();
  return true;
end $$;

-- Interna: o quarto está livre no período? (confirmadas, bloqueios e pendentes dentro do prazo ocupam)
create or replace function public.quarto_livre(p_quarto uuid, p_in date, p_out date)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from reservas r
    where r.quarto_id = p_quarto
      and r.check_in  < p_out
      and r.check_out > p_in
      and (r.status in ('confirmada', 'bloqueio_manual')
           or (r.status = 'aguardando_pagamento' and r.expira_em > now()))
  );
$$;

-- Pública: quartos ativos, com capacidade suficiente e livres em TODAS as noites do período.
create or replace function public.quartos_disponiveis(p_check_in date, p_check_out date, p_hospedes int default 1)
returns setof public.quartos language sql stable security definer set search_path = public as $$
  select q.*
  from quartos q
  where q.ativo
    and p_check_out > p_check_in
    and q.capacidade >= greatest(coalesce(p_hospedes, 1), 1)
    and quarto_livre(q.id, p_check_in, p_check_out)
  order by q.diaria, q.nome;
$$;

-- Pública: períodos ocupados de um quarto (sem nenhum dado pessoal).
create or replace function public.datas_ocupadas(p_quarto uuid)
returns table (check_in date, check_out date) language sql stable security definer set search_path = public as $$
  select r.check_in, r.check_out
  from reservas r
  where r.quarto_id = p_quarto
    and r.check_out >= current_date
    and (r.status in ('confirmada', 'bloqueio_manual')
         or (r.status = 'aguardando_pagamento' and r.expira_em > now()))
  order by r.check_in;
$$;

-- Hóspede logado: cria a reserva "aguardando pagamento" e trava o quarto por 30 minutos.
-- O valor é SEMPRE calculado aqui no banco (nunca vem do navegador).
create or replace function public.criar_reserva(p_quarto uuid, p_check_in date, p_check_out date, p_hospedes int)
returns public.reservas language plpgsql security definer set search_path = public as $$
declare
  v_q      quartos;
  v_res    reservas;
  v_noites int;
begin
  if auth.uid() is null then
    raise exception 'Faça login para reservar.';
  end if;
  if p_check_in < (now() at time zone 'America/Sao_Paulo')::date then
    raise exception 'A data de entrada já passou.';
  end if;
  if p_check_out <= p_check_in then
    raise exception 'A saída precisa ser depois da entrada.';
  end if;

  select * into v_q from quartos where id = p_quarto and ativo;
  if not found then
    raise exception 'Quarto indisponível.';
  end if;
  if p_hospedes < 1 or p_hospedes > v_q.capacidade then
    raise exception 'Este quarto aceita de 1 a % hóspedes.', v_q.capacidade;
  end if;

  -- Evita duas pessoas reservando o mesmo quarto ao mesmo tempo
  perform pg_advisory_xact_lock(hashtext(p_quarto::text));

  -- Se o próprio usuário já tem uma reserva pendente idêntica, reaproveita
  select * into v_res from reservas
   where usuario_id = auth.uid() and quarto_id = p_quarto
     and check_in = p_check_in and check_out = p_check_out
     and status = 'aguardando_pagamento' and expira_em > now()
   limit 1;
  if found then
    return v_res;
  end if;

  if not quarto_livre(p_quarto, p_check_in, p_check_out) then
    raise exception 'Este quarto não está mais disponível nessas datas.';
  end if;

  v_noites := p_check_out - p_check_in;

  insert into reservas (quarto_id, usuario_id, check_in, check_out, hospedes, valor_total, status, expira_em)
  values (p_quarto, auth.uid(), p_check_in, p_check_out, p_hospedes, v_q.diaria * v_noites,
          'aguardando_pagamento', now() + interval '30 minutes')
  returning * into v_res;

  return v_res;
end $$;

-- Hóspede logado: desiste de uma reserva que ainda não foi paga.
create or replace function public.cancelar_minha_reserva(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update reservas
     set status = 'cancelada', expira_em = null, observacao = 'cancelada pelo hóspede'
   where id = p_id and usuario_id = auth.uid() and status = 'aguardando_pagamento';
end $$;

-- Administrador: bloqueio manual (reserva fechada por telefone/balcão ou manutenção).
create or replace function public.bloquear_datas(
  p_quarto uuid, p_check_in date, p_check_out date,
  p_observacao text default null, p_hospedes int default 1, p_valor numeric default 0)
returns public.reservas language plpgsql security definer set search_path = public as $$
declare v_res reservas;
begin
  if not eh_admin() then
    raise exception 'Apenas administradores.';
  end if;
  if p_check_out <= p_check_in then
    raise exception 'A saída precisa ser depois da entrada.';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_quarto::text));
  if not quarto_livre(p_quarto, p_check_in, p_check_out) then
    raise exception 'Já existe reserva ou bloqueio nessas datas.';
  end if;

  insert into reservas (quarto_id, usuario_id, check_in, check_out, hospedes, valor_total,
                        forma_pagamento, status, observacao)
  values (p_quarto, null, p_check_in, p_check_out, greatest(coalesce(p_hospedes, 1), 1),
          greatest(coalesce(p_valor, 0), 0), 'balcao', 'bloqueio_manual', p_observacao)
  returning * into v_res;
  return v_res;
end $$;

-- Cancela pendências vencidas (o painel chama isto ao abrir; também pode rodar no pg_cron).
create or replace function public.limpar_pendentes_expiradas()
returns int language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  update reservas
     set status = 'cancelada', observacao = 'expirada'
   where status = 'aguardando_pagamento' and expira_em <= now();
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- ---------------------------------------------------------------------
-- 3. PERMISSÕES DAS FUNÇÕES
-- ---------------------------------------------------------------------
revoke execute on function public.handle_new_user()                       from public, anon, authenticated;
revoke execute on function public.proteger_profile()                      from public, anon, authenticated;
revoke execute on function public.quarto_livre(uuid, date, date)          from public, anon, authenticated;

revoke execute on function public.eh_admin()                              from public;
grant  execute on function public.eh_admin()                              to anon, authenticated;

revoke execute on function public.quartos_disponiveis(date, date, int)    from public;
grant  execute on function public.quartos_disponiveis(date, date, int)    to anon, authenticated;
revoke execute on function public.datas_ocupadas(uuid)                    from public;
grant  execute on function public.datas_ocupadas(uuid)                    to anon, authenticated;

revoke execute on function public.ativar_admin(text, text)                from public, anon;
revoke execute on function public.criar_reserva(uuid, date, date, int)    from public, anon;
revoke execute on function public.cancelar_minha_reserva(uuid)            from public, anon;
revoke execute on function public.bloquear_datas(uuid, date, date, text, int, numeric) from public, anon;
revoke execute on function public.limpar_pendentes_expiradas()            from public, anon;
grant  execute on function public.ativar_admin(text, text)                to authenticated;
grant  execute on function public.criar_reserva(uuid, date, date, int)    to authenticated;
grant  execute on function public.cancelar_minha_reserva(uuid)            to authenticated;
grant  execute on function public.bloquear_datas(uuid, date, date, text, int, numeric) to authenticated;
grant  execute on function public.limpar_pendentes_expiradas()            to authenticated;

-- ---------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.admin_autorizacoes enable row level security;
alter table public.admin_tentativas   enable row level security;
alter table public.quartos            enable row level security;
alter table public.reservas           enable row level security;
alter table public.configuracoes_site enable row level security;

-- Tabelas de autorização: nenhuma policy = ninguém acessa pela API (só funções do banco)
revoke all on public.admin_autorizacoes from anon, authenticated;
revoke all on public.admin_tentativas   from anon, authenticated;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.eh_admin());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- quartos: visitantes veem só os ativos; admin vê e altera tudo
drop policy if exists quartos_select on public.quartos;
create policy quartos_select on public.quartos for select to anon, authenticated
  using (ativo or public.eh_admin());
drop policy if exists quartos_admin on public.quartos;
create policy quartos_admin on public.quartos for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

-- reservas: hóspede vê só as suas; admin vê e altera todas. Criação só pelas funções acima.
drop policy if exists reservas_select on public.reservas;
create policy reservas_select on public.reservas for select to authenticated
  using (usuario_id = auth.uid() or public.eh_admin());
drop policy if exists reservas_admin on public.reservas;
create policy reservas_admin on public.reservas for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

-- configuracoes_site: leitura pública, edição só do admin
drop policy if exists config_select on public.configuracoes_site;
create policy config_select on public.configuracoes_site for select to anon, authenticated using (true);
drop policy if exists config_update on public.configuracoes_site;
create policy config_update on public.configuracoes_site for update to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

-- ---------------------------------------------------------------------
-- 5. STORAGE (fotos dos quartos e do carrossel)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('hostel-fotos', 'hostel-fotos', true)
on conflict (id) do nothing;

drop policy if exists fotos_leitura on storage.objects;
create policy fotos_leitura on storage.objects for select
  using (bucket_id = 'hostel-fotos');
drop policy if exists fotos_admin_insert on storage.objects;
create policy fotos_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'hostel-fotos' and public.eh_admin());
drop policy if exists fotos_admin_update on storage.objects;
create policy fotos_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'hostel-fotos' and public.eh_admin());
drop policy if exists fotos_admin_delete on storage.objects;
create policy fotos_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'hostel-fotos' and public.eh_admin());

-- ---------------------------------------------------------------------
-- 6. CADASTRE A FAMÍLIA (rode UMA vez por pessoa, trocando CPF, nome e código)
-- ---------------------------------------------------------------------
-- insert into public.admin_autorizacoes (cpf, nome, codigo_hash)
-- values ('00000000000', 'Nome da pessoa', crypt('TROQUE-ESTE-CODIGO', gen_salt('bf')));

-- ---------------------------------------------------------------------
-- 7. (Opcional) limpeza automática a cada 5 minutos, se pg_cron estiver ativo:
-- select cron.schedule('limpar-pendentes', '*/5 * * * *', 'select public.limpar_pendentes_expiradas()');
-- ---------------------------------------------------------------------
