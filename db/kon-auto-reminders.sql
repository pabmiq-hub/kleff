-- Konektum: recordatorio automático del evento.
-- Cada participante se "reserva" aquí antes de enviarle el recordatorio, para
-- que la tarea programada pueda repetirse sin enviar dos veces a nadie.
CREATE TABLE IF NOT EXISTS public.kon_reminder_claims (
  event_id uuid NOT NULL REFERENCES public.kon_events(id) ON DELETE CASCADE,
  participant_id uuid NOT NULL REFERENCES public.kon_participants(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'retry')),
  attempts integer NOT NULL DEFAULT 1,
  due_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, participant_id)
);
GRANT ALL ON public.kon_reminder_claims TO service_role;
ALTER TABLE public.kon_reminder_claims ENABLE ROW LEVEL SECURITY;

-- Los eventos nuevos recuerdan solos 24 h antes, salvo que se cambie en Ajustes.
ALTER TABLE public.kon_events ALTER COLUMN reminder_mode SET DEFAULT '24h';

-- Tarea programada (solo en la base propia): un envío al día a las 18:00 de Madrid.
-- pg_cron va en UTC, así que se llama en las dos horas UTC posibles (verano/invierno)
-- y la web ignora la que no es las 18:00; dentro de esa hora se repite cada 10 minutos
-- para terminar lotes grandes y reintentar fallos. Repetirla no envía nada dos veces.
SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname = 'kon-event-reminders';
SELECT cron.schedule(
  'kon-event-reminders',
  '*/10 16,17 * * *',
  $$ select net.http_post(url:='https://kleff.es/api/public/hooks/kon-reminders', headers:='{"Content-Type": "application/json"}'::jsonb, body:='{}'::jsonb, timeout_milliseconds:=120000) $$
);
