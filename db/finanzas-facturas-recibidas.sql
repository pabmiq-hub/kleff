-- Facturas recibidas (de proveedores) y su IVA soportado en la previsión de impuestos.
create table if not exists public.facturas_recibidas (
  id uuid primary key default gen_random_uuid(),
  numero_factura text,
  fecha_emision date not null default current_date,
  proveedor_nombre text not null,
  proveedor_nif text,
  base_imponible numeric(10,2) not null default 0,
  porcentaje_iva numeric(5,2) not null default 21,
  importe_iva numeric(10,2) generated always as (round(base_imponible * porcentaje_iva / 100, 2)) stored,
  total numeric(10,2) generated always as (base_imponible + round(base_imponible * porcentaje_iva / 100, 2)) stored,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'pagada')),
  fecha_pago date,
  concepto text,
  adjunto_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.facturas_recibidas to authenticated;
grant all on public.facturas_recibidas to service_role;

alter table public.facturas_recibidas enable row level security;

drop policy if exists "finanzas lectura" on public.facturas_recibidas;
create policy "finanzas lectura" on public.facturas_recibidas for select to authenticated
  using (public.puede_leer_finanzas((select auth.uid())));
drop policy if exists "finanzas insertar" on public.facturas_recibidas;
create policy "finanzas insertar" on public.facturas_recibidas for insert to authenticated
  with check (public.puede_escribir_finanzas((select auth.uid())));
drop policy if exists "finanzas editar" on public.facturas_recibidas;
create policy "finanzas editar" on public.facturas_recibidas for update to authenticated
  using (public.puede_escribir_finanzas((select auth.uid())))
  with check (public.puede_escribir_finanzas((select auth.uid())));
drop policy if exists "finanzas borrar" on public.facturas_recibidas;
create policy "finanzas borrar" on public.facturas_recibidas for delete to authenticated
  using (public.puede_escribir_finanzas((select auth.uid())));

create index if not exists facturas_recibidas_fecha_idx on public.facturas_recibidas (fecha_emision desc);

drop trigger if exists facturas_recibidas_updated_at on public.facturas_recibidas;
create trigger facturas_recibidas_updated_at before update on public.facturas_recibidas
  for each row execute function public.set_updated_at();

alter table public.impuestos_previstos
  add column if not exists iva_soportado_total numeric(12,2) not null default 0;
