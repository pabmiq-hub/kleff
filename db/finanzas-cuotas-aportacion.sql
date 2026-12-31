-- Cuotas de socios ↔ aportaciones: una cuota pagada tiene como mucho una aportación enlazada.
-- Si se borra la cuota (p. ej. al eliminar al socio) la aportación se conserva: el dinero entró.
alter table public.aportaciones
  add column if not exists cuota_id uuid references public.cuotas_socios(id) on delete set null;
create unique index if not exists aportaciones_cuota_id_key on public.aportaciones (cuota_id) where cuota_id is not null;
insert into public.categorias_movimiento (nombre, tipo)
select 'Cuotas de socios', 'ingreso'
where not exists (
  select 1 from public.categorias_movimiento where lower(nombre) = 'cuotas de socios' and tipo = 'ingreso'
);
notify pgrst, 'reload schema';
