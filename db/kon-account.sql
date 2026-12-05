-- Cuenta de participante de Konektum: avatar guardado en el perfil único.
ALTER TABLE public.kon_global_participants
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS avatar_config jsonb;
ALTER TABLE public.kon_global_participants
  DROP CONSTRAINT IF EXISTS kon_global_participants_avatar_url_check;
ALTER TABLE public.kon_global_participants
  ADD CONSTRAINT kon_global_participants_avatar_url_check
  CHECK (avatar_url IS NULL OR (length(avatar_url) < 300000 AND avatar_url ~ '^data:image/(png|jpeg|webp|svg\+xml)[;,]'));
NOTIFY pgrst, 'reload schema';
