-- Solidario: recordatorio de recogida de premios pendientes.
-- pickup_send_at fija el momento del envío; vacío = 3 días después del evento a las 12:00 (Europe/Madrid).
ALTER TABLE public.solidario_events ADD COLUMN IF NOT EXISTS pickup_deadline date;
ALTER TABLE public.solidario_events ADD COLUMN IF NOT EXISTS pickup_send_at timestamptz;
ALTER TABLE public.solidario_events ADD COLUMN IF NOT EXISTS pickup_paused boolean NOT NULL DEFAULT false;

-- Una fila por persona (correo normalizado) y edición: nunca se recuerda dos veces.
CREATE TABLE IF NOT EXISTS public.solidario_pickup_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.solidario_events(id) ON DELETE CASCADE,
  email_key text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','failed','skipped')),
  attempts int NOT NULL DEFAULT 0,
  batch_day date,
  claimed_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, email_key)
);
CREATE INDEX IF NOT EXISTS solidario_pickup_sends_status_idx ON public.solidario_pickup_sends (event_id, status, created_at);
GRANT ALL ON public.solidario_pickup_sends TO service_role;
ALTER TABLE public.solidario_pickup_sends ENABLE ROW LEVEL SECURITY;
