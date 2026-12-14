ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS slug_es text,
  ADD COLUMN IF NOT EXISTS slug_ca text,
  ADD COLUMN IF NOT EXISTS slug_en text,
  ADD COLUMN IF NOT EXISTS old_slugs text[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'blog_posts_locale_slug_format') THEN
    ALTER TABLE public.blog_posts ADD CONSTRAINT blog_posts_locale_slug_format CHECK (
      (slug_es IS NULL OR slug_es ~ '^[a-z0-9][a-z0-9-]{1,200}$') AND
      (slug_ca IS NULL OR slug_ca ~ '^[a-z0-9][a-z0-9-]{1,200}$') AND
      (slug_en IS NULL OR slug_en ~ '^[a-z0-9][a-z0-9-]{1,200}$')
    );
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS blog_posts_slug_es_key ON public.blog_posts (slug_es) WHERE slug_es IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS blog_posts_slug_ca_key ON public.blog_posts (slug_ca) WHERE slug_ca IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS blog_posts_slug_en_key ON public.blog_posts (slug_en) WHERE slug_en IS NOT NULL;
CREATE INDEX IF NOT EXISTS blog_posts_old_slugs_idx ON public.blog_posts USING gin (old_slugs);

COMMENT ON COLUMN public.blog_posts.slug IS 'Legacy slug shared by all languages; kept so old links still resolve. Per-language slugs live in slug_es/slug_ca/slug_en.';