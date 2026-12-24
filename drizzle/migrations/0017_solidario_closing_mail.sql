-- Solidario: correo de cierre (gracias + reseña de Google) en paquetes diarios.
-- closing_message es el saludo en castellano (CA/EN en i18n); closing_started_at activa el envío.
ALTER TABLE public.solidario_events ADD COLUMN IF NOT EXISTS closing_message text NOT NULL DEFAULT '';
ALTER TABLE public.solidario_events ADD COLUMN IF NOT EXISTS closing_started_at timestamptz;

-- Una fila por persona (correo normalizado) y edición: nunca se envía dos veces.
-- batch_day es el día (Europe/Madrid) en que se intentó el envío y cuenta para el cupo diario.
CREATE TABLE IF NOT EXISTS public.solidario_closing_sends (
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
CREATE INDEX IF NOT EXISTS solidario_closing_sends_status_idx ON public.solidario_closing_sends (event_id, status, created_at);
GRANT ALL ON public.solidario_closing_sends TO service_role;
ALTER TABLE public.solidario_closing_sends ENABLE ROW LEVEL SECURITY;
