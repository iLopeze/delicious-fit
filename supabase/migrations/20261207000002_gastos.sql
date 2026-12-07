-- Gastos del negocio, artículos leídos del ticket, día en que entra el dinero y fotos de tickets

create table gastos (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  lugar text not null check (lugar in ('costco', 'ley', 'fruteria', 'gasolina', 'otro')),
  tipo text not null check (tipo in ('ingredientes', 'desechables', 'gasolina', 'otro')),
  monto int not null check (monto >= 0),
  foto_path text,
  creado_en timestamptz not null default now()
);
create index on gastos (fecha);

create table gasto_articulos (
  id uuid primary key default gen_random_uuid(),
  gasto_id uuid not null references gastos (id) on delete cascade,
  descripcion text not null,
  cantidad numeric not null default 1,
  precio int not null,
  excluido boolean not null default false
);

alter table gastos enable row level security;
alter table gasto_articulos enable row level security;
create policy "con sesion" on gastos for all to authenticated using (true) with check (true);
create policy "con sesion" on gasto_articulos for all to authenticated using (true) with check (true);
grant select, insert, update, delete on gastos, gasto_articulos to authenticated;

alter table pedidos add column cobrado_el date;
update pedidos set cobrado_el = fecha where estado_pago = 'pagado' and plan_id is null and cobrado_el is null;

insert into config (clave, valor) values ('gasto_fijo_mensual', '75000') on conflict (clave) do nothing;

insert into storage.buckets (id, name, public) values ('tickets', 'tickets', false) on conflict (id) do nothing;
create policy "tickets con sesion leer" on storage.objects for select to authenticated using (bucket_id = 'tickets');
create policy "tickets con sesion subir" on storage.objects for insert to authenticated with check (bucket_id = 'tickets');
create policy "tickets con sesion borrar" on storage.objects for delete to authenticated using (bucket_id = 'tickets');
