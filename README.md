# ATLAS — B2B textile marketplace (MVP)

**Local Manufacturers. Global Opportunities.**

Next.js (App Router, TypeScript, Tailwind v4) + Supabase (Postgres, Auth, Storage, Realtime).
UI is fully translated into English, Russian and Uzbek.

## 1. Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the two Supabase values
npm run dev                  # http://localhost:3000
```

Without Supabase credentials the app still runs, but shows a **“Backend not connected”**
notice instead of data, and sign-in is disabled. Nothing is faked.

Checks: `npm run typecheck`, `npm run lint`, `npm run build`.

## 2. Connect Supabase

1. Create a project at <https://supabase.com>.
2. **Project Settings → API**: copy the *Project URL* and the *anon public* key into `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
   The `service_role` key is **not** used anywhere — never put it in this app.
3. **SQL Editor**: run the files in `supabase/migrations/` in order
   (`…0001_schema.sql` … `…0005_grants.sql`), or paste the combined `supabase/setup.sql` once.
   Or with the Supabase CLI: `supabase link` then `supabase db push`.
4. Optional demo data: run `supabase/seed.sql` in the SQL Editor (it creates demo users,
   so it must run with the SQL Editor's privileged role). All demo content is marked “Sample”.
5. Restart `npm run dev`.

### Auth settings (Supabase dashboard → Authentication)

- **URL Configuration**: Site URL = your site (e.g. `http://localhost:3000`);
  add `http://localhost:3000/auth/callback` (and your production `…/auth/callback`) to *Redirect URLs*.
- **Email**: for quick demos you can turn off *Confirm email*; otherwise configure SMTP.
  Password reset emails link back to `/auth/callback?next=/reset-password`.
- **Google OAuth** (optional): *Providers → Google* — add a Google Cloud OAuth client ID/secret
  and set the authorized redirect URI shown by Supabase
  (`https://YOUR-PROJECT.supabase.co/auth/v1/callback`). New Google users pick their role on `/onboarding`.

### Realtime

`…0002_logic_and_rls.sql` adds `public.messages` to the `supabase_realtime` publication.
Chat also polls every few seconds, so it keeps working if Realtime is disabled.

## 3. Demo accounts (after running `seed.sql`)

Password for all: `AtlasDemo2026!`

| Role | Email |
| --- | --- |
| Supplier (Fergana Loom & Knit, UZ) | `fergana@demo.atlas.example` |
| Supplier (Anatolia Denim Atelier, TR) | `anatolia@demo.atlas.example` |
| Buyer (Hoffmann Apparel GmbH, DE) | `buyer.hoffmann@demo.atlas.example` |
| Buyer (Brightline Hospitality, GB) | `buyer.brightline@demo.atlas.example` |

Other suppliers: `oqsaroy@`, `lisboa@`, `indus@`, `mekong@`, `tiruppur@` (same domain); buyer `buyer.nordvik@`.

## 4. Security model

- Row Level Security is enabled on every table; nothing relies on disabling it.
- Privileged transitions (accepting quotations → orders, order status changes, reorders,
  starting conversations) run in `SECURITY DEFINER` Postgres functions that check the caller.
- CRM records are visible only to the owning supplier; API writes cannot link a CRM record
  to a platform buyer (`…0004_crm_guard.sql`).
- Storage: `product-images` (5 MB, JPEG/PNG/WebP/AVIF) and `company-logos` (2 MB, + SVG);
  uploads are only allowed into the user's own `<company_id>/` folder.
- No payment processing or logistics — orders record agreed terms and status only.

## 5. Languages

Public pages have one URL per language: English has no prefix (`/marketplace`), Russian and
Uzbek use `/ru/...` and `/uz/...`. Private pages (dashboard, sign-in) keep plain URLs.

For a visitor without a language URL the locale is chosen by: manual choice (cookie
`atlas-locale-manual`) → otherwise region/browser (Uzbekistan → `uz`; Russia and
Russian-speaking regions → `ru`; else `en`). Opening an unprefixed public page in another
language redirects to that language's URL. User-generated content is not translated.

## 6. SEO

- **Domain:** set `NEXT_PUBLIC_SITE_URL` to the production domain. Canonical URLs, hreflang,
  Open Graph, `/sitemap.xml` and `/robots.txt` all use it.
- **Indexing:** only the production deployment is indexable. Vercel preview builds, and any build
  with `NEXT_PUBLIC_ALLOW_INDEXING=false`, send `noindex` everywhere.
- **Private pages:** dashboard, onboarding and auth pages send `noindex` (meta tag and
  `X-Robots-Tag` header); `/dashboard`, `/onboarding` and `/auth/` are disallowed in robots.txt.
- **Language versions:** every public page links its `en` / `ru` / `uz` versions and
  `x-default` (English) with hreflang, in the HTML and in the sitemap.
- **Sitemap:** home, marketplace, supplier directory, categories and supplier countries that have
  public listings, plus every published product and supplier profile. Sample (demo) data is
  excluded and marked `noindex`. Rebuilt hourly.
- **Listings:** category and page URLs are indexable; search, price, MOQ, sort and view
  combinations are `noindex` with a canonical to the base listing.
- **Structured data (JSON-LD):** Organization and WebSite on the home page, Product with the
  supplier's price range and MOQ on product pages, Organization on supplier profiles, and
  BreadcrumbList on listings and detail pages. Only facts shown on the page are used: no
  ratings, reviews or availability claims.
- After deploying, submit `https://YOUR-DOMAIN/sitemap.xml` in Google Search Console and check
  pages with the Rich Results Test. Rankings depend on content quality, links and competition,
  and are not guaranteed.
