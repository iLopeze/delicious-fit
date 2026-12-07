-- Dinero en centavos enteros. Fechas en hora de Culiacán (America/Mazatlan).

create table config (clave text primary key, valor text not null);

create table tarifas_envio (rango text primary key, precio int not null check (precio >= 0));

create table lugares (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  zona text not null,
  direccion text,
  ubicacion_url text,
  rango text not null references tarifas_envio(rango),
  tarifa_fija int check (tarifa_fija >= 0)
);

create table clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text not null unique,
  lugar_id uuid not null references lugares(id),
  hora_comida time not null,
  referencia text,
  proteina_preferida text
);

create table platillos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  precio int not null check (precio >= 0),
  proteinas text[] not null default '{}',
  aderezos text[] not null default '{}',
  activo boolean not null default true
);

create table extras (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  precio int not null check (precio >= 0),
  activo boolean not null default true
);

create table menu (fecha date primary key, platillo_id uuid not null references platillos(id));

create table planes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes(id),
  dias int not null check (dias in (3, 4, 5, 6)),
  precio int not null,
  pagado_el date not null,
  forma_pago text not null check (forma_pago in ('efectivo', 'transferencia', 'tarjeta')),
  comision_tarjeta int not null default 0
);

create table plan_dias (
  plan_id uuid not null references planes(id) on delete cascade,
  fecha date not null,
  pausado boolean not null default false,
  proteina text,
  primary key (plan_id, fecha)
);

create table pedidos (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  cliente_id uuid not null references clientes(id),
  lugar_id uuid not null references lugares(id),
  plan_id uuid references planes(id),
  hora_comida time not null,
  estado text not null default 'por_preparar' check (estado in ('por_preparar', 'empacado', 'entregado', 'cancelado')),
  estado_pago text not null check (estado_pago in ('pagado', 'cobrar_al_entregar', 'fiado')),
  forma_pago text check (forma_pago in ('efectivo', 'transferencia', 'tarjeta')),
  envio int not null default 0,
  venta int not null default 0,
  comision_tarjeta int not null default 0,
  nota text,
  creado_en timestamptz not null default now(),
  unique (plan_id, fecha)
);
create index pedidos_fecha on pedidos(fecha);

create table pedido_lineas (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references pedidos(id) on delete cascade,
  proteina text,
  aderezo text,
  porcion int not null check (porcion in (120, 150, 180, 220)),
  cantidad int not null check (cantidad > 0),
  precio int not null
);

create table pedido_extras (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references pedidos(id) on delete cascade,
  extra_id uuid not null references extras(id),
  cantidad int not null check (cantidad > 0),
  precio int not null
);

create table abonos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes(id),
  fecha date not null,
  monto int not null check (monto > 0),
  forma_pago text not null check (forma_pago in ('efectivo', 'transferencia', 'tarjeta')),
  comision_tarjeta int not null default 0
);

-- Solo los 2 usuarios con sesión pueden leer y escribir
do $$
declare t text;
begin
  foreach t in array array['config','tarifas_envio','lugares','clientes','platillos','extras','menu','planes','plan_dias','pedidos','pedido_lineas','pedido_extras','abonos'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "con sesion" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

alter publication supabase_realtime add table pedidos;

-- Valores iniciales del negocio
insert into config values ('comision_pct', '3.5'), ('cierre', '11:30'), ('envio_semanal', '13000'), ('envio_semanal_compartido', '5500');
insert into tarifas_envio values ('2.5km', 1500), ('5km', 2500), ('7.5km', 3500), ('10km', 4500), ('+10km', 5500);
insert into extras (nombre, precio) values ('Chips de plátano', 3000), ('Churros de amaranto', 2500), ('Bebida del día', 2500), ('Bebida con estevia', 3000);
