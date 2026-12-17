-- 1. content_pages: only published pages for public/members, all for super_admin
DROP POLICY IF EXISTS "content_pages_select_public" ON public.content_pages;
DROP POLICY IF EXISTS "content_pages_admin_all" ON public.content_pages;

CREATE POLICY "content_pages_select_anon"
  ON public.content_pages FOR SELECT TO anon
  USING (is_published = true);

CREATE POLICY "content_pages_select_authenticated"
  ON public.content_pages FOR SELECT TO authenticated
  USING (is_published = true OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

CREATE POLICY "content_pages_admin_insert"
  ON public.content_pages FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

CREATE POLICY "content_pages_admin_update"
  ON public.content_pages FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

CREATE POLICY "content_pages_admin_delete"
  ON public.content_pages FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

-- 2. content_page_blocks: only visible blocks of published pages for public/members, all for super_admin
DROP POLICY IF EXISTS "content_page_blocks_select_public" ON public.content_page_blocks;
DROP POLICY IF EXISTS "content_page_blocks_admin_all" ON public.content_page_blocks;

CREATE POLICY "content_page_blocks_select_anon"
  ON public.content_page_blocks FOR SELECT TO anon
  USING (
    hidden = false
    AND EXISTS (
      SELECT 1 FROM public.content_pages p
      WHERE p.id = content_page_blocks.page_id AND p.is_published = true
    )
  );

CREATE POLICY "content_page_blocks_select_authenticated"
  ON public.content_page_blocks FOR SELECT TO authenticated
  USING (
    (
      hidden = false
      AND EXISTS (
        SELECT 1 FROM public.content_pages p
        WHERE p.id = content_page_blocks.page_id AND p.is_published = true
      )
    )
    OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role))
  );

CREATE POLICY "content_page_blocks_admin_insert"
  ON public.content_page_blocks FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

CREATE POLICY "content_page_blocks_admin_update"
  ON public.content_page_blocks FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

CREATE POLICY "content_page_blocks_admin_delete"
  ON public.content_page_blocks FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

-- 3. content_sections: restrict direct Data API reads to super_admin (public reads go via server functions)
DROP POLICY IF EXISTS "content_sections_select_public" ON public.content_sections;

CREATE POLICY "content_sections_admin_select"
  ON public.content_sections FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

-- 4. content_redirects: remove public SELECT (redirects are resolved via server functions)
DROP POLICY IF EXISTS "content_redirects_select_public" ON public.content_redirects;

-- 5. bgg_games: only active games for public/members, all for super_admin
DROP POLICY IF EXISTS "bgg_games_select_public" ON public.bgg_games;

CREATE POLICY "bgg_games_select_anon"
  ON public.bgg_games FOR SELECT TO anon
  USING (is_active = true);

CREATE POLICY "bgg_games_select_authenticated"
  ON public.bgg_games FOR SELECT TO authenticated
  USING (is_active = true OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

-- 6. featured_games: only currently active featured games for members, all for super_admin
DROP POLICY IF EXISTS "Authenticated can view featured" ON public.featured_games;
DROP POLICY IF EXISTS "Super admins can manage featured" ON public.featured_games;

CREATE POLICY "featured_games_select_authenticated"
  ON public.featured_games FOR SELECT TO authenticated
  USING (
    (start_date <= CURRENT_DATE AND end_date >= CURRENT_DATE)
    OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role))
  );

CREATE POLICY "featured_games_admin_insert"
  ON public.featured_games FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

CREATE POLICY "featured_games_admin_update"
  ON public.featured_games FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

CREATE POLICY "featured_games_admin_delete"
  ON public.featured_games FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'super_admin'::public.app_role)));

-- 7 & 8. storage.objects: prevent public listing of avatars and media buckets (public URLs still work)
DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;

CREATE POLICY "avatars_user_select"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'avatars'::text
    AND (
      owner_id = (select auth.uid()::text)
      OR (select public.has_role((select auth.uid()), 'super_admin'::public.app_role))
    )
  );

DROP POLICY IF EXISTS "media public read" ON storage.objects;

CREATE POLICY "media admin select"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'media'::text
    AND (select public.has_role((select auth.uid()), 'super_admin'::public.app_role))
  );