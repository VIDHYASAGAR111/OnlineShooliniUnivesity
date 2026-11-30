-- ==============================================================================
-- Shoolini University Online — Centralized Blog CMS & Lead Management Migration
-- Non-destructive, idempotent PostgreSQL + RLS upgrade script
-- Safe to run in Supabase SQL Editor on existing project (alczjjbvtiepelkttarr)
-- ==============================================================================

-- 1. Extend existing `leads` table with full source attribution & university fields
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS university_name TEXT DEFAULT 'Shoolini University Online';
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS university_slug TEXT DEFAULT 'shoolini';
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'website';
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS source_page TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS source_url TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS source_blog_title TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS source_blog_slug TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS form_name TEXT DEFAULT 'Admission Enquiry Form';
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS reference_id TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS admin_notes TEXT;

CREATE INDEX IF NOT EXISTS idx_leads_website_created ON public.leads (website_source, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_source_blog ON public.leads (source_blog_slug);
CREATE INDEX IF NOT EXISTS idx_leads_phone_created ON public.leads (phone, created_at DESC);

-- 2. Extend existing `blog_posts` table with rich CMS & SEO columns
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS content_html TEXT;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS category_name TEXT DEFAULT 'Admissions & UGC Guides';
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS category_slug TEXT DEFAULT 'admissions-and-ugc-guides';
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}'::TEXT[];
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS author_name TEXT DEFAULT 'Shoolini University Online Editorial';
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS author_id TEXT;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS image_alt TEXT;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS image_title TEXT;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS primary_keyword TEXT;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS og_title TEXT;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS og_description TEXT;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS og_image TEXT;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS robots TEXT DEFAULT 'index, follow';
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS faqs_json JSONB DEFAULT '[]'::JSONB;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS cta_json JSONB DEFAULT '{}'::JSONB;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS show_toc BOOLEAN DEFAULT TRUE;
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;

-- Expand status check constraint if present to support workflow statuses
DO $$
DECLARE
  con_name TEXT;
BEGIN
  SELECT conname INTO con_name
  FROM pg_constraint
  WHERE conrelid = 'public.blog_posts'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%status%';
  IF con_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.blog_posts DROP CONSTRAINT %I', con_name);
  END IF;
  ALTER TABLE public.blog_posts
    ADD CONSTRAINT blog_posts_status_check
    CHECK (status IN ('draft', 'pending_review', 'published', 'scheduled'));
EXCEPTION WHEN others THEN
  NULL;
END $$;

-- 3. CMS Supporting Tables (Website-scoped)
CREATE TABLE IF NOT EXISTS public.blog_categories (
  id TEXT PRIMARY KEY,
  website_id TEXT NOT NULL REFERENCES public.websites(website_id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT DEFAULT '',
  seo_title TEXT,
  meta_description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (website_id, slug)
);

CREATE TABLE IF NOT EXISTS public.blog_authors (
  id TEXT PRIMARY KEY,
  website_id TEXT NOT NULL REFERENCES public.websites(website_id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  role_title TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '/icon-512x512.png',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (website_id, slug)
);

CREATE TABLE IF NOT EXISTS public.blog_media (
  id TEXT PRIMARY KEY,
  website_id TEXT NOT NULL REFERENCES public.websites(website_id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  url TEXT NOT NULL,
  alt_text TEXT DEFAULT '',
  mime_type TEXT DEFAULT 'image/jpeg',
  size_bytes BIGINT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cms_settings (
  website_id TEXT PRIMARY KEY REFERENCES public.websites(website_id) ON DELETE CASCADE,
  university_name TEXT NOT NULL DEFAULT 'Shoolini University Online',
  default_robots TEXT DEFAULT 'index, follow',
  default_cta_heading TEXT,
  default_cta_description TEXT,
  default_cta_button_text TEXT,
  helpline_phone TEXT,
  support_email TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Strict Row Level Security (RLS)
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_settings ENABLE ROW LEVEL SECURITY;

-- Leads RLS: Anyone can submit a lead (INSERT only); NEVER allow public SELECT/UPDATE/DELETE
DROP POLICY IF EXISTS "Public can submit leads" ON public.leads;
CREATE POLICY "Public can submit leads" ON public.leads
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(trim(coalesce(name, ''))) >= 2
    AND char_length(trim(coalesce(phone, ''))) >= 10
    AND char_length(trim(coalesce(website_source, ''))) >= 2
  );

DROP POLICY IF EXISTS "Admins can read leads" ON public.leads;
CREATE POLICY "Admins can read leads" ON public.leads
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.blog_admins ba
      WHERE ba.user_id = auth.uid()
        AND (ba.role = 'master_admin' OR ba.website_id = 'shoolini')
    )
  );

DROP POLICY IF EXISTS "Admins can update leads" ON public.leads;
CREATE POLICY "Admins can update leads" ON public.leads
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.blog_admins ba
      WHERE ba.user_id = auth.uid()
        AND (ba.role = 'master_admin' OR ba.website_id = 'shoolini')
    )
  );

-- Blog Posts RLS: Public sees ONLY published non-future posts; Admins manage only their website or master_admin
DROP POLICY IF EXISTS "Public reads published blogs" ON public.blog_posts;
CREATE POLICY "Public reads published blogs" ON public.blog_posts
  FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND (published_at IS NULL OR published_at <= NOW())
  );

DROP POLICY IF EXISTS "Admins manage website blogs" ON public.blog_posts;
CREATE POLICY "Admins manage website blogs" ON public.blog_posts
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.blog_admins ba
      WHERE ba.user_id = auth.uid()
        AND (ba.role = 'master_admin' OR ba.website_id = blog_posts.website_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.blog_admins ba
      WHERE ba.user_id = auth.uid()
        AND (ba.role = 'master_admin' OR ba.website_id = blog_posts.website_id)
    )
  );

-- Supporting CMS tables RLS
DROP POLICY IF EXISTS "Public reads categories" ON public.blog_categories;
CREATE POLICY "Public reads categories" ON public.blog_categories FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage categories" ON public.blog_categories;
CREATE POLICY "Admins manage categories" ON public.blog_categories FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.blog_admins ba WHERE ba.user_id = auth.uid() AND (ba.role = 'master_admin' OR ba.website_id = blog_categories.website_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.blog_admins ba WHERE ba.user_id = auth.uid() AND (ba.role = 'master_admin' OR ba.website_id = blog_categories.website_id)));

DROP POLICY IF EXISTS "Public reads authors" ON public.blog_authors;
CREATE POLICY "Public reads authors" ON public.blog_authors FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage authors" ON public.blog_authors;
CREATE POLICY "Admins manage authors" ON public.blog_authors FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.blog_admins ba WHERE ba.user_id = auth.uid() AND (ba.role = 'master_admin' OR ba.website_id = blog_authors.website_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.blog_admins ba WHERE ba.user_id = auth.uid() AND (ba.role = 'master_admin' OR ba.website_id = blog_authors.website_id)));

DROP POLICY IF EXISTS "Admins manage media" ON public.blog_media;
CREATE POLICY "Admins manage media" ON public.blog_media FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.blog_admins ba WHERE ba.user_id = auth.uid() AND (ba.role = 'master_admin' OR ba.website_id = blog_media.website_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.blog_admins ba WHERE ba.user_id = auth.uid() AND (ba.role = 'master_admin' OR ba.website_id = blog_media.website_id)));

DROP POLICY IF EXISTS "Public reads settings" ON public.cms_settings;
CREATE POLICY "Public reads settings" ON public.cms_settings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage settings" ON public.cms_settings;
CREATE POLICY "Admins manage settings" ON public.cms_settings FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.blog_admins ba WHERE ba.user_id = auth.uid() AND (ba.role = 'master_admin' OR ba.website_id = cms_settings.website_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.blog_admins ba WHERE ba.user_id = auth.uid() AND (ba.role = 'master_admin' OR ba.website_id = cms_settings.website_id)));
