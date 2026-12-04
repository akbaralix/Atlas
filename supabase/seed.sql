-- =============================================================================
-- ATLAS — DEMONSTRATION DATA
--
-- Everything in this file is SAMPLE DATA for product demonstrations:
--  * All companies, people, products, prices and conversations are fictional.
--  * No company is verified and no certification is claimed.
--  * Demo accounts use the reserved domain "demo.atlas.example".
--  * Product photos are from Unsplash (Unsplash License).
--
-- Safe to re-run: existing demo accounts (and everything they own) are
-- removed first. Run AFTER the migrations, in the Supabase SQL editor or with
-- `supabase db reset` (local). Demo password for every account:  AtlasDemo2026!
-- =============================================================================

set search_path = public, extensions;

-- 0. Remove previous demo data ------------------------------------------------
delete from auth.users where email like '%@demo.atlas.example';

-- 1. Demo auth users (profiles are created by the on_auth_user_created trigger)
with u(id, email, full_name, role) as (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'oqsaroy@demo.atlas.example',   'Dilshod Karimov',   'supplier'),
  ('a0000000-0000-4000-8000-000000000002'::uuid, 'fergana@demo.atlas.example',   'Malika Yusupova',   'supplier'),
  ('a0000000-0000-4000-8000-000000000003'::uuid, 'anatolia@demo.atlas.example',  'Emre Aksoy',        'supplier'),
  ('a0000000-0000-4000-8000-000000000004'::uuid, 'lisboa@demo.atlas.example',    'Inês Carvalho',     'supplier'),
  ('a0000000-0000-4000-8000-000000000005'::uuid, 'indus@demo.atlas.example',     'Bilal Qureshi',     'supplier'),
  ('a0000000-0000-4000-8000-000000000006'::uuid, 'mekong@demo.atlas.example',    'Linh Tran',         'supplier'),
  ('a0000000-0000-4000-8000-000000000007'::uuid, 'tiruppur@demo.atlas.example',  'Priya Raman',       'supplier'),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'buyer.hoffmann@demo.atlas.example',   'Lena Hoffmann',   'buyer'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'buyer.brightline@demo.atlas.example', 'James Whitfield', 'buyer'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'buyer.nordvik@demo.atlas.example',    'Sofia Lindqvist', 'buyer')
)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, email_change_token_current,
  recovery_token, phone_change, phone_change_token, reauthentication_token)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  crypt('AtlasDemo2026!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', u.full_name, 'role', u.role, 'is_demo', true),
  now() - interval '200 days', now(),
  '', '', '', '', '', '', '', ''
from u;

insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select u.id::text, u.id,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u where u.email like '%@demo.atlas.example';

update public.profiles set job_title = v.title
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'Export Manager'),
  ('a0000000-0000-4000-8000-000000000002'::uuid, 'Head of Sales'),
  ('a0000000-0000-4000-8000-000000000003'::uuid, 'Sales Director'),
  ('a0000000-0000-4000-8000-000000000004'::uuid, 'Key Account Manager'),
  ('a0000000-0000-4000-8000-000000000005'::uuid, 'Export Sales Lead'),
  ('a0000000-0000-4000-8000-000000000006'::uuid, 'Business Development'),
  ('a0000000-0000-4000-8000-000000000007'::uuid, 'Merchandising Manager'),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'Sourcing Manager'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'Procurement Lead'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'Category Buyer')
) as v(id, title)
where profiles.id = v.id;

-- 2. Companies -----------------------------------------------------------------
insert into public.companies (id, owner_id, kind, name, country, city, description, business_type,
  established_year, production_capacity, website, contact_email, cover_url, is_demo, created_at) values
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'supplier',
   'Oqsaroy Cotton Works', 'UZ', 'Tashkent',
   'Sample company. Vertically organised cotton spinning and weaving operation producing combed yarns, poplin and cambric fabrics for apparel and home textile brands.',
   'mill', 2009, 'Approx. 450,000 meters of woven fabric per month (sample figure)', null,
   'oqsaroy@demo.atlas.example', 'https://images.unsplash.com/photo-1597386983929-d55c63310a18?auto=format&fit=crop&w=1600&q=80', true, now() - interval '190 days'),
  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'supplier',
   'Fergana Loom & Knit', 'UZ', 'Fergana',
   'Sample company. Knitting and garment manufacturing for private-label basics — t-shirts, hoodies and sweatshirts — from locally sourced cotton.',
   'garment_factory', 2014, 'Approx. 120,000 garments per month (sample figure)', null,
   'fergana@demo.atlas.example', 'https://images.unsplash.com/photo-1727870752396-6dd99c347164?auto=format&fit=crop&w=1600&q=80', true, now() - interval '185 days'),
  ('c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', 'supplier',
   'Anatolia Denim Atelier', 'TR', 'Izmir',
   'Sample company. Denim fabric and five-pocket garment production with in-house washing and finishing.',
   'manufacturer', 2004, 'Approx. 60,000 garments per month (sample figure)', null,
   'anatolia@demo.atlas.example', 'https://images.unsplash.com/photo-1742280924174-02fce8662acb?auto=format&fit=crop&w=1600&q=80', true, now() - interval '180 days'),
  ('c0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000004', 'supplier',
   'Lisboa Home Linens', 'PT', 'Guimarães',
   'Sample company. Bed linen, curtains and decorative home textiles in cotton and linen blends for hospitality and retail.',
   'manufacturer', 1998, 'Approx. 25,000 bed linen sets per month (sample figure)', null,
   'lisboa@demo.atlas.example', 'https://images.unsplash.com/photo-1768745800951-d4a44467774f?auto=format&fit=crop&w=1600&q=80', true, now() - interval '175 days'),
  ('c0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000005', 'supplier',
   'Indus Terry Textiles', 'PK', 'Karachi',
   'Sample company. Terry towelling for hotels, spas and retail — bath, hand and pool towels in custom sizes and weights.',
   'manufacturer', 2001, 'Approx. 300 tonnes of terry products per month (sample figure)', null,
   'indus@demo.atlas.example', 'https://images.unsplash.com/photo-1474128670149-7082a8d370ea?auto=format&fit=crop&w=1600&q=80', true, now() - interval '170 days'),
  ('c0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000006', 'supplier',
   'Mekong Garment Partners', 'VN', 'Ho Chi Minh City',
   'Sample company. Cut-and-sew production for workwear and woven fabrics, serving distributors and uniform programmes.',
   'garment_factory', 2011, 'Approx. 90,000 garments per month (sample figure)', null,
   'mekong@demo.atlas.example', 'https://images.unsplash.com/photo-1772351721253-1008627c8c50?auto=format&fit=crop&w=1600&q=80', true, now() - interval '160 days'),
  ('c0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000007', 'supplier',
   'Tiruppur Knit Fabrics', 'IN', 'Tiruppur',
   'Sample company. Knitted fabrics, yarn-dyed shirting and knitwear for apparel brands and wholesalers.',
   'manufacturer', 2007, 'Approx. 200 tonnes of knitted fabric per month (sample figure)', null,
   'tiruppur@demo.atlas.example', 'https://images.unsplash.com/photo-1719462193176-9b1d513c8053?auto=format&fit=crop&w=1600&q=80', true, now() - interval '150 days'),
  ('c1000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'buyer',
   'Hoffmann Apparel GmbH', 'DE', 'Hamburg',
   'Sample company. Private-label apparel brand sourcing basics and denim.', 'brand', 2012, null, null,
   'buyer.hoffmann@demo.atlas.example', null, true, now() - interval '140 days'),
  ('c1000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'buyer',
   'Brightline Hospitality Supply', 'GB', 'Manchester',
   'Sample company. Supplies linens and towels to hotel groups.', 'wholesaler', 2016, null, null,
   'buyer.brightline@demo.atlas.example', null, true, now() - interval '135 days'),
  ('c1000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'buyer',
   'Nordvik Workwear AB', 'SE', 'Gothenburg',
   'Sample company. Distributor of workwear and uniforms in the Nordics.', 'wholesaler', 2010, null, null,
   'buyer.nordvik@demo.atlas.example', null, true, now() - interval '130 days');

-- 3. Products ------------------------------------------------------------------
insert into public.products (id, company_id, category_id, title, description, price_min, price_max, currency,
  unit, moq, material, composition, colors, production_capacity, country_of_origin, status, is_demo, created_at)
select p.id, p.company_id, c.id, p.title, p.description, p.price_min, p.price_max, p.currency,
       p.unit, p.moq, p.material, p.composition, p.colors, p.capacity, p.origin, p.status, true,
       now() - make_interval(days => p.age)
from (values
  ('d0000000-0000-4000-8000-000000000001'::uuid, 'c0000000-0000-4000-8000-000000000001'::uuid, 'cotton-fabric',
   'Combed Cotton Poplin, 120 GSM', 'Sample listing. Plain-weave poplin from combed cotton yarns with a smooth, crisp hand. Suitable for shirts, dresses and linings. Supplied on rolls; widths and finishes confirmed per order.',
   2.10, 2.80, 'USD', 'meter', 1000, 'Cotton', '100% cotton', array['White','Ecru','Sky Blue','Navy','Black'], 'Approx. 150,000 m / month', 'UZ', 'published', 12),
  ('d0000000-0000-4000-8000-000000000002'::uuid, 'c0000000-0000-4000-8000-000000000001'::uuid, 'cotton-fabric',
   'Printed Cotton Cambric', 'Sample listing. Lightweight cambric with rotary prints. Buyer artwork accepted; strike-offs available before bulk production.',
   2.40, 3.20, 'USD', 'meter', 800, 'Cotton', '100% cotton', array['Custom prints'], 'Approx. 80,000 m / month', 'UZ', 'published', 20),
  ('d0000000-0000-4000-8000-000000000003'::uuid, 'c0000000-0000-4000-8000-000000000001'::uuid, 'other',
   'Combed Cotton Yarn Ne 30/1', 'Sample listing. Ring-spun combed cotton yarn for knitting. Packed on cones; lab test reports available on request per lot.',
   3.10, 3.60, 'USD', 'kg', 1000, 'Cotton yarn', '100% cotton', array['Raw White'], 'Approx. 400 t / month', 'UZ', 'published', 35),
  ('d0000000-0000-4000-8000-000000000004'::uuid, 'c0000000-0000-4000-8000-000000000002'::uuid, 't-shirts',
   'Heavyweight Cotton T-Shirt, 220 GSM', 'Sample listing. Boxy-fit crew-neck t-shirt in heavyweight single jersey. Private-label neck labels, custom colours and printing available.',
   3.40, 4.20, 'USD', 'piece', 500, 'Cotton jersey', '100% cotton', array['White','Black','Heather Grey','Sand','Olive'], 'Approx. 40,000 pcs / month', 'UZ', 'published', 5),
  ('d0000000-0000-4000-8000-000000000005'::uuid, 'c0000000-0000-4000-8000-000000000002'::uuid, 't-shirts',
   'Classic Crew-Neck T-Shirt, 160 GSM', 'Sample listing. Everyday regular-fit t-shirt. Side-seamed construction, taped shoulders. Size range XS–3XL.',
   2.20, 2.90, 'USD', 'piece', 1000, 'Cotton jersey', '100% cotton', array['White','Black','Navy','Red','Royal Blue','Bottle Green'], 'Approx. 60,000 pcs / month', 'UZ', 'published', 9),
  ('d0000000-0000-4000-8000-000000000006'::uuid, 'c0000000-0000-4000-8000-000000000002'::uuid, 'hoodies',
   'Brushed Fleece Hoodie, 320 GSM', 'Sample listing. Pullover hoodie in brushed-back fleece with double-layer hood and kangaroo pocket. Embroidery and printing available.',
   8.50, 11.00, 'USD', 'piece', 300, 'Cotton-polyester fleece', '80% cotton, 20% polyester', array['Black','Heather Grey','Navy','Cream'], 'Approx. 15,000 pcs / month', 'UZ', 'published', 14),
  ('d0000000-0000-4000-8000-000000000007'::uuid, 'c0000000-0000-4000-8000-000000000002'::uuid, 'hoodies',
   'Zip-Through Sweat Jacket', 'Sample listing — draft. Full-zip sweat jacket; specification being finalised.',
   9.20, 12.00, 'USD', 'piece', 300, 'Cotton-polyester fleece', '80% cotton, 20% polyester', array['Black','Grey'], null, 'UZ', 'draft', 2),
  ('d0000000-0000-4000-8000-000000000008'::uuid, 'c0000000-0000-4000-8000-000000000003'::uuid, 'denim',
   'Stretch Denim Fabric, 11.5 oz', 'Sample listing. Right-hand twill stretch denim for jeans and jackets. Indigo and black shades; shrinkage and stretch values confirmed per lot.',
   4.10, 4.90, 'USD', 'meter', 1500, 'Denim', '98% cotton, 2% elastane', array['Indigo','Mid Blue','Black'], 'Approx. 200,000 m / month', 'TR', 'published', 7),
  ('d0000000-0000-4000-8000-000000000009'::uuid, 'c0000000-0000-4000-8000-000000000003'::uuid, 'denim',
   'Men''s Straight-Fit Jeans', 'Sample listing. Five-pocket straight-fit jeans with in-house washes. Custom trims, labels and wash development available.',
   11.50, 14.00, 'USD', 'piece', 300, 'Denim', '99% cotton, 1% elastane', array['Rinse','Stone Wash','Light Wash','Black'], 'Approx. 25,000 pcs / month', 'TR', 'published', 16),
  ('d0000000-0000-4000-8000-000000000010'::uuid, 'c0000000-0000-4000-8000-000000000003'::uuid, 'denim',
   'Selvedge Denim, 13 oz', 'Sample listing. Shuttle-loom style selvedge denim for premium jeans programmes.',
   6.80, 8.20, 'EUR', 'meter', 800, 'Denim', '100% cotton', array['Raw Indigo'], 'Approx. 30,000 m / month', 'TR', 'published', 28),
  ('d0000000-0000-4000-8000-000000000011'::uuid, 'c0000000-0000-4000-8000-000000000004'::uuid, 'bed-linen',
   'Percale Bed Linen Set, 200 TC', 'Sample listing. Duvet cover, fitted sheet and two pillowcases in cotton percale. Hotel and retail sizes; custom packaging available.',
   24.00, 32.00, 'EUR', 'set', 200, 'Cotton percale', '100% cotton', array['White','Ivory','Stone'], 'Approx. 10,000 sets / month', 'PT', 'published', 4),
  ('d0000000-0000-4000-8000-000000000012'::uuid, 'c0000000-0000-4000-8000-000000000004'::uuid, 'bed-linen',
   'Stonewashed Linen Duvet Cover', 'Sample listing. Relaxed stonewashed linen duvet cover with button closure.',
   38.00, 46.00, 'EUR', 'set', 150, 'Linen', '100% linen', array['Natural','Clay','Sage','Charcoal'], 'Approx. 4,000 pcs / month', 'PT', 'published', 18),
  ('d0000000-0000-4000-8000-000000000013'::uuid, 'c0000000-0000-4000-8000-000000000004'::uuid, 'home-textiles',
   'Cotton Canvas Cushion Covers', 'Sample listing. 45×45 cm cushion covers in cotton canvas with concealed zip.',
   3.90, 5.20, 'EUR', 'piece', 500, 'Cotton canvas', '100% cotton', array['Off White','Sand','Terracotta','Forest'], 'Approx. 30,000 pcs / month', 'PT', 'published', 24),
  ('d0000000-0000-4000-8000-000000000014'::uuid, 'c0000000-0000-4000-8000-000000000004'::uuid, 'home-textiles',
   'Linen-Blend Curtain Panels', 'Sample listing. Ready-made curtain panels with tape heading; custom drops on request.',
   14.00, 19.00, 'EUR', 'piece', 200, 'Linen-cotton blend', '55% linen, 45% cotton', array['Natural','White','Grey'], 'Approx. 8,000 pcs / month', 'PT', 'published', 31),
  ('d0000000-0000-4000-8000-000000000015'::uuid, 'c0000000-0000-4000-8000-000000000005'::uuid, 'towels',
   'Hotel Bath Towel, 600 GSM', 'Sample listing. Ring-spun terry bath towel with dobby border, 70×140 cm. Embroidered logos available.',
   3.20, 4.10, 'USD', 'piece', 1000, 'Cotton terry', '100% cotton', array['White','Ivory','Grey'], 'Approx. 150,000 pcs / month', 'PK', 'published', 6),
  ('d0000000-0000-4000-8000-000000000016'::uuid, 'c0000000-0000-4000-8000-000000000005'::uuid, 'towels',
   'Striped Pool & Beach Towel', 'Sample listing. Yarn-dyed striped terry towel, 90×170 cm, for hotels and resorts.',
   4.50, 5.60, 'USD', 'piece', 800, 'Cotton terry', '100% cotton', array['Navy/White','Teal/White','Sand/White'], 'Approx. 50,000 pcs / month', 'PK', 'published', 22),
  ('d0000000-0000-4000-8000-000000000017'::uuid, 'c0000000-0000-4000-8000-000000000006'::uuid, 'workwear',
   'Hi-Visibility Safety Vest', 'Sample listing. Mesh safety vest with reflective tape and hook-and-loop closure. Can be produced to the buyer''s required standard; compliance documentation is confirmed per order.',
   2.80, 3.60, 'USD', 'piece', 1000, 'Polyester mesh', '100% polyester', array['Fluorescent Yellow','Fluorescent Orange'], 'Approx. 100,000 pcs / month', 'VN', 'published', 3),
  ('d0000000-0000-4000-8000-000000000018'::uuid, 'c0000000-0000-4000-8000-000000000006'::uuid, 'workwear',
   'Brushed Flannel Work Shirt', 'Sample listing. Heavy brushed flannel shirt with chest pockets and reinforced seams.',
   6.20, 7.40, 'USD', 'piece', 500, 'Cotton flannel', '100% cotton', array['Grey Check','Red Check','Blue Check'], 'Approx. 20,000 pcs / month', 'VN', 'published', 11),
  ('d0000000-0000-4000-8000-000000000019'::uuid, 'c0000000-0000-4000-8000-000000000006'::uuid, 'woven-fabric',
   'Poly-Cotton Woven Twill', 'Sample listing. Durable 2/1 twill for uniforms and workwear, available in solid dyed shades.',
   1.90, 2.60, 'USD', 'meter', 2000, 'Twill', '65% polyester, 35% cotton', array['Navy','Black','Khaki','Royal Blue'], 'Approx. 300,000 m / month', 'VN', 'published', 26),
  ('d0000000-0000-4000-8000-000000000020'::uuid, 'c0000000-0000-4000-8000-000000000007'::uuid, 'knitted-fabric',
   'Cotton Rib Knit 1×1', 'Sample listing. 1×1 rib knit fabric for cuffs, collars and fitted garments. Open-width or tubular.',
   6.20, 7.10, 'USD', 'kg', 500, 'Rib knit', '95% cotton, 5% elastane', array['White','Black','Red','Custom dyed'], 'Approx. 60 t / month', 'IN', 'published', 8),
  ('d0000000-0000-4000-8000-000000000021'::uuid, 'c0000000-0000-4000-8000-000000000007'::uuid, 'knitted-fabric',
   'Combed Cotton Single Jersey, 160 GSM', 'Sample listing. Soft single jersey for t-shirts and loungewear, reactive dyed.',
   5.80, 6.90, 'USD', 'kg', 500, 'Single jersey', '100% cotton', array['White','Black','Melange','Custom dyed'], 'Approx. 120 t / month', 'IN', 'published', 13),
  ('d0000000-0000-4000-8000-000000000022'::uuid, 'c0000000-0000-4000-8000-000000000007'::uuid, 'woven-fabric',
   'Yarn-Dyed Check Shirting', 'Sample listing. Yarn-dyed poplin checks for casual shirts. Design library available; custom developments from 1,200 m.',
   2.70, 3.40, 'USD', 'meter', 1200, 'Poplin', '100% cotton', array['Blue/White','Grey/Black'], 'Approx. 90,000 m / month', 'IN', 'published', 19),
  ('d0000000-0000-4000-8000-000000000023'::uuid, 'c0000000-0000-4000-8000-000000000007'::uuid, 'other',
   'Cable Knit Sweater', 'Sample listing. Chunky cable knit crew-neck sweater in a soft wool blend.',
   9.00, 12.00, 'USD', 'piece', 300, 'Wool blend knit', '50% wool, 50% acrylic', array['Oatmeal','Charcoal','Camel'], 'Approx. 12,000 pcs / month', 'IN', 'published', 40)
) as p(id, company_id, cat, title, description, price_min, price_max, currency, unit, moq, material, composition, colors, capacity, origin, status, age)
join public.categories c on c.slug = p.cat;

insert into public.product_images (product_id, url, position)
select ('d0000000-0000-4000-8000-0000000000' || lpad(v.n::text, 2, '0'))::uuid,
       'https://images.unsplash.com/' || v.photo || '?auto=format&fit=crop&w=1600&q=80', v.pos
from (values
  (1, 'photo-1630920501459-f3e99320c4a5', 0), (1, 'photo-1605069570254-96087576536c', 1), (1, 'photo-1640767760729-7bfb6ce43ad4', 2),
  (2, 'photo-1623310658847-33f12eaab710', 0), (2, 'photo-1649930536248-df58fd1f54f8', 1),
  (3, 'photo-1597386983929-d55c63310a18', 0), (3, 'photo-1681003258654-10f89d4e4753', 1),
  (4, 'photo-1778671394516-8270eac13c42', 0), (4, 'photo-1562157873-818bc0726f68', 1),
  (5, 'photo-1640747624372-5968cbcf9a76', 0), (5, 'photo-1716951884284-4d138f2c42b2', 1), (5, 'photo-1786280870376-888fa1b03bba', 2),
  (6, 'photo-1674572228409-67e576e7d993', 0), (6, 'photo-1641642231157-0849081598a2', 1),
  (7, 'photo-1732106383523-c4489264c9d4', 0),
  (8, 'photo-1694725369097-16efee947998', 0), (8, 'photo-1624378440847-4a64ee1a889d', 1),
  (9, 'photo-1746824245653-1bb1575b4689', 0), (9, 'photo-1715758889706-08aef3e1df84', 1), (9, 'photo-1604176354204-9268737828e4', 2),
  (10, 'photo-1715758890375-3a6c8ac2e640', 0), (10, 'photo-1576995853123-5a10305d93c0', 1),
  (11, 'photo-1619292585355-ab0e3fd509fe', 0), (11, 'photo-1639690222445-595b0794bbd4', 1), (11, 'photo-1762199904138-d163fe89540a', 2),
  (12, 'photo-1619001904482-b0628b82b3e9', 0), (12, 'photo-1615911577983-e2bb805354b3', 1),
  (13, 'photo-1629949008265-af1bcaf59786', 0), (13, 'photo-1713952852616-1827a2f0cf51', 1),
  (14, 'photo-1754613389158-3b13a051a81a', 0), (14, 'photo-1528458909336-e7a0adfed0a5', 1),
  (15, 'photo-1733980403355-1f60487f99f9', 0),
  (16, 'photo-1635352558665-0b01650e9b84', 0),
  (17, 'photo-1662309376159-b95fb193d96b', 0),
  (18, 'photo-1782227290216-8ef26139b7fa', 0), (18, 'photo-1513689071062-5992efcaf8d3', 1),
  (19, 'photo-1640767760729-7bfb6ce43ad4', 0), (19, 'photo-1771098206650-81d713e2e2b9', 1),
  (20, 'photo-1619459075136-2b53c6153d4f', 0),
  (21, 'photo-1595026525047-dfa997df8a4a', 0), (21, 'photo-1602706294170-1fed8eecd9f9', 1),
  (22, 'photo-1634640234915-b0f41a1eaaa3', 0), (22, 'photo-1513689071062-5992efcaf8d3', 1),
  (23, 'photo-1601379327928-bedfaf9da2d0', 0), (23, 'photo-1633972767447-5098f0322a45', 1)
) as v(n, photo, pos);

-- 4. Business workflow: RFQs -> quotations -> orders --------------------------
-- Runs through the same database functions the application uses, so CRM
-- records, order history and notifications are produced consistently.
do $$
declare
  -- people
  lena    constant uuid := 'b0000000-0000-4000-8000-000000000001';
  james   constant uuid := 'b0000000-0000-4000-8000-000000000002';
  sofia   constant uuid := 'b0000000-0000-4000-8000-000000000003';
  s_oqs   constant uuid := 'a0000000-0000-4000-8000-000000000001';
  s_fer   constant uuid := 'a0000000-0000-4000-8000-000000000002';
  s_ana   constant uuid := 'a0000000-0000-4000-8000-000000000003';
  s_lis   constant uuid := 'a0000000-0000-4000-8000-000000000004';
  s_ind   constant uuid := 'a0000000-0000-4000-8000-000000000005';
  s_mek   constant uuid := 'a0000000-0000-4000-8000-000000000006';
  s_tir   constant uuid := 'a0000000-0000-4000-8000-000000000007';
  -- companies
  c_oqs   constant uuid := 'c0000000-0000-4000-8000-000000000001';
  c_fer   constant uuid := 'c0000000-0000-4000-8000-000000000002';
  c_ana   constant uuid := 'c0000000-0000-4000-8000-000000000003';
  c_lis   constant uuid := 'c0000000-0000-4000-8000-000000000004';
  c_ind   constant uuid := 'c0000000-0000-4000-8000-000000000005';
  c_mek   constant uuid := 'c0000000-0000-4000-8000-000000000006';
  c_tir   constant uuid := 'c0000000-0000-4000-8000-000000000007';
  r uuid; q uuid; o uuid; o_prev uuid; conv uuid; cust uuid;

begin
  -- R1: Lena -> Fergana, heavyweight tees, accepted, now in production
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, description, quantity, unit, target_price, currency, destination_country, delivery_date, requirements)
  values (lena, c_fer, 'd0000000-0000-4000-8000-000000000004', 'Heavyweight Cotton T-Shirt, 220 GSM',
          'Boxy fit, 4 colours, sizes S–XXL. Woven neck label with our logo.', 5000, 'piece', 3.60, 'USD', 'DE', current_date + 60,
          'Individual polybags, 20 pcs per carton. Pre-production sample required.')
  returning id into r;
  insert into quotations (rfq_id, supplier_company_id, created_by, unit_price, currency, moq, production_time_days, valid_until, message)
  values (r, c_fer, s_fer, 3.75, 'USD', 500, 45, current_date + 30,
          'Price includes woven labels and polybags. Pre-production samples within 10 days of confirmation.')
  returning id into q;
  o := public._respond_to_quotation(lena, q, true);
  perform public._update_order_status(s_fer, o, 'confirmed', 'Pre-production sample approved.');
  perform public._update_order_status(s_fer, o, 'in_production', 'Cutting started.');
  update rfqs set created_at = now() - interval '34 days' where id = r;
  update quotations set created_at = now() - interval '32 days', responded_at = now() - interval '30 days' where id = q;
  update orders set created_at = now() - interval '30 days' where id = o;
  update order_events set created_at = now() - interval '30 days' where order_id = o and status = 'pending_confirmation';
  update order_events set created_at = now() - interval '26 days' where order_id = o and status = 'confirmed';
  update order_events set created_at = now() - interval '12 days' where order_id = o and status = 'in_production';

  -- R13 (older): Lena -> Fergana, classic tees, completed — shows repeat business
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, description, quantity, unit, target_price, currency, destination_country, delivery_date)
  values (lena, c_fer, 'd0000000-0000-4000-8000-000000000005', 'Classic Crew-Neck T-Shirt, 160 GSM',
          'Trial order, white and black only.', 2000, 'piece', 2.40, 'USD', 'DE', current_date + 30)
  returning id into r;
  insert into quotations (rfq_id, supplier_company_id, created_by, unit_price, currency, moq, production_time_days, valid_until, message)
  values (r, c_fer, s_fer, 2.45, 'USD', 1000, 30, current_date + 14, 'Trial order pricing.')
  returning id into q;
  o_prev := public._respond_to_quotation(lena, q, true);
  perform public._update_order_status(s_fer, o_prev, 'confirmed', null);
  perform public._update_order_status(s_fer, o_prev, 'in_production', null);
  perform public._update_order_status(s_fer, o_prev, 'ready_for_shipment', null);
  perform public._update_order_status(s_fer, o_prev, 'shipped', 'Shipped by sea freight.');
  perform public._update_order_status(lena, o_prev, 'completed', 'Goods received in good condition.');
  update rfqs set created_at = now() - interval '130 days', delivery_date = current_date - 70 where id = r;
  update quotations set created_at = now() - interval '128 days', responded_at = now() - interval '126 days', valid_until = current_date - 110 where id = q;
  update orders set created_at = now() - interval '126 days', expected_delivery = current_date - 75 where id = o_prev;
  update order_events set created_at = now() - interval '126 days' where order_id = o_prev and status = 'pending_confirmation';
  update order_events set created_at = now() - interval '124 days' where order_id = o_prev and status = 'confirmed';
  update order_events set created_at = now() - interval '118 days' where order_id = o_prev and status = 'in_production';
  update order_events set created_at = now() - interval '96 days'  where order_id = o_prev and status = 'ready_for_shipment';
  update order_events set created_at = now() - interval '94 days'  where order_id = o_prev and status = 'shipped';
  update order_events set created_at = now() - interval '72 days'  where order_id = o_prev and status = 'completed';

  -- R2: Lena -> Anatolia, jeans, quotation awaiting the buyer's decision
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, description, quantity, unit, target_price, currency, destination_country, delivery_date, requirements)
  values (lena, c_ana, 'd0000000-0000-4000-8000-000000000009', 'Men''s Straight-Fit Jeans',
          'Two washes (rinse, stone). Size run 30–38.', 1200, 'piece', 12.00, 'USD', 'DE', current_date + 75, 'Custom leather patch and buttons.')
  returning id into r;
  insert into quotations (rfq_id, supplier_company_id, created_by, unit_price, currency, moq, production_time_days, valid_until, message)
  values (r, c_ana, s_ana, 12.80, 'USD', 300, 50, current_date + 21,
          'Includes custom patch and branded buttons. Wash standards can be sent before confirmation.');
  update rfqs set created_at = now() - interval '6 days' where id = r;
  update quotations set created_at = now() - interval '2 days' where rfq_id = r;

  -- R8: Lena -> Oqsaroy, poplin, waiting for a quotation
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, description, quantity, unit, target_price, currency, destination_country, delivery_date)
  values (lena, c_oqs, 'd0000000-0000-4000-8000-000000000001', 'Combed Cotton Poplin, 120 GSM',
          'Optical white and navy, 150 cm width.', 6000, 'meter', 2.30, 'USD', 'DE', current_date + 50)
  returning id into r;
  update rfqs set created_at = now() - interval '1 day' where id = r;

  -- R11: Sofia -> Fergana, hoodies, waiting for a quotation
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, description, quantity, unit, target_price, currency, destination_country, delivery_date, requirements)
  values (sofia, c_fer, 'd0000000-0000-4000-8000-000000000006', 'Brushed Fleece Hoodie, 320 GSM',
          'Navy and black, chest embroidery 8 cm.', 800, 'piece', 9.00, 'USD', 'SE', current_date + 55, 'Embroidery file will be provided.')
  returning id into r;
  update rfqs set created_at = now() - interval '20 hours' where id = r;

  -- R12: James -> Fergana, classic tees, quotation pending
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, description, quantity, unit, target_price, currency, destination_country, delivery_date)
  values (james, c_fer, 'd0000000-0000-4000-8000-000000000005', 'Classic Crew-Neck T-Shirt, 160 GSM',
          'Staff uniforms for hotel housekeeping teams, white only.', 3000, 'piece', 2.30, 'USD', 'GB', current_date + 45)
  returning id into r;
  insert into quotations (rfq_id, supplier_company_id, created_by, unit_price, currency, moq, production_time_days, valid_until, message)
  values (r, c_fer, s_fer, 2.38, 'USD', 1000, 28, current_date + 14, 'White only, standard sizing. Price valid for 14 days.');
  update rfqs set created_at = now() - interval '9 days' where id = r;
  update quotations set created_at = now() - interval '7 days' where rfq_id = r;

  -- R3: James -> Indus Terry, bath towels, accepted and shipped
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, description, quantity, unit, target_price, currency, destination_country, delivery_date, requirements)
  values (james, c_ind, 'd0000000-0000-4000-8000-000000000015', 'Hotel Bath Towel, 600 GSM',
          'White, 70×140 cm, dobby border.', 8000, 'piece', 3.40, 'USD', 'GB', current_date + 20, 'Packed 10 per bundle.')
  returning id into r;
  insert into quotations (rfq_id, supplier_company_id, created_by, unit_price, currency, moq, production_time_days, valid_until, message)
  values (r, c_ind, s_ind, 3.55, 'USD', 1000, 35, current_date + 20, 'Includes bundle packing.')
  returning id into q;
  o := public._respond_to_quotation(james, q, true);
  perform public._update_order_status(s_ind, o, 'confirmed', null);
  perform public._update_order_status(s_ind, o, 'in_production', null);
  perform public._update_order_status(s_ind, o, 'ready_for_shipment', null);
  perform public._update_order_status(s_ind, o, 'shipped', 'Container loaded.');
  update rfqs set created_at = now() - interval '58 days' where id = r;
  update quotations set created_at = now() - interval '56 days', responded_at = now() - interval '55 days' where id = q;
  update orders set created_at = now() - interval '55 days' where id = o;
  update order_events set created_at = now() - interval '55 days' where order_id = o and status = 'pending_confirmation';
  update order_events set created_at = now() - interval '53 days' where order_id = o and status = 'confirmed';
  update order_events set created_at = now() - interval '45 days' where order_id = o and status = 'in_production';
  update order_events set created_at = now() - interval '12 days' where order_id = o and status = 'ready_for_shipment';
  update order_events set created_at = now() - interval '8 days'  where order_id = o and status = 'shipped';

  -- R4 (older): James -> Indus Terry, pool towels, completed
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, quantity, unit, target_price, currency, destination_country)
  values (james, c_ind, 'd0000000-0000-4000-8000-000000000016', 'Striped Pool & Beach Towel', 2000, 'piece', 4.80, 'USD', 'GB')
  returning id into r;
  insert into quotations (rfq_id, supplier_company_id, created_by, unit_price, currency, moq, production_time_days, valid_until)
  values (r, c_ind, s_ind, 4.95, 'USD', 800, 30, current_date + 10)
  returning id into q;
  o := public._respond_to_quotation(james, q, true);
  perform public._update_order_status(s_ind, o, 'confirmed', null);
  perform public._update_order_status(s_ind, o, 'in_production', null);
  perform public._update_order_status(s_ind, o, 'ready_for_shipment', null);
  perform public._update_order_status(s_ind, o, 'shipped', null);
  perform public._update_order_status(james, o, 'completed', null);
  update rfqs set created_at = now() - interval '110 days' where id = r;
  update quotations set created_at = now() - interval '108 days', responded_at = now() - interval '107 days', valid_until = current_date - 95 where id = q;
  update orders set created_at = now() - interval '107 days', expected_delivery = current_date - 60 where id = o;
  update order_events set created_at = now() - interval '107 days' where order_id = o and status = 'pending_confirmation';
  update order_events set created_at = now() - interval '105 days' where order_id = o and status = 'confirmed';
  update order_events set created_at = now() - interval '100 days' where order_id = o and status = 'in_production';
  update order_events set created_at = now() - interval '80 days'  where order_id = o and status = 'ready_for_shipment';
  update order_events set created_at = now() - interval '78 days'  where order_id = o and status = 'shipped';
  update order_events set created_at = now() - interval '60 days'  where order_id = o and status = 'completed';

  -- R5: James -> Lisboa, percale sets, quotation pending
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, description, quantity, unit, target_price, currency, destination_country, delivery_date)
  values (james, c_lis, 'd0000000-0000-4000-8000-000000000011', 'Percale Bed Linen Set, 200 TC',
          'King and super-king sizes for a hotel refurbishment.', 600, 'set', 26.00, 'EUR', 'GB', current_date + 40)
  returning id into r;
  insert into quotations (rfq_id, supplier_company_id, created_by, unit_price, currency, moq, production_time_days, valid_until, message)
  values (r, c_lis, s_lis, 27.50, 'EUR', 200, 30, current_date + 18, 'Price for king/super-king mix, hotel packing.');
  update rfqs set created_at = now() - interval '5 days' where id = r;
  update quotations set created_at = now() - interval '3 days' where rfq_id = r;

  -- R9: James -> Lisboa, cushion covers, quotation expired
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, quantity, unit, target_price, currency, destination_country)
  values (james, c_lis, 'd0000000-0000-4000-8000-000000000013', 'Cotton Canvas Cushion Covers', 1500, 'piece', 4.00, 'EUR', 'GB')
  returning id into r;
  insert into quotations (rfq_id, supplier_company_id, created_by, unit_price, currency, moq, production_time_days, valid_until)
  values (r, c_lis, s_lis, 4.40, 'EUR', 500, 25, current_date + 1);
  update quotations set status = 'expired', valid_until = current_date - 10, created_at = now() - interval '40 days' where rfq_id = r;
  update rfqs set status = 'expired', created_at = now() - interval '42 days' where id = r;

  -- R6: Sofia -> Mekong, hi-vis vests, waiting for a quotation
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, description, quantity, unit, target_price, currency, destination_country, delivery_date, requirements)
  values (sofia, c_mek, 'd0000000-0000-4000-8000-000000000017', 'Hi-Visibility Safety Vest',
          'Yellow, sizes M–3XL, printed back logo.', 10000, 'piece', 2.90, 'USD', 'SE', current_date + 50,
          'Compliance documentation for the required standard must be provided with the quotation.')
  returning id into r;
  update rfqs set created_at = now() - interval '2 days' where id = r;

  -- R7: Sofia -> Mekong, flannel shirts, quotation rejected by buyer
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, quantity, unit, target_price, currency, destination_country)
  values (sofia, c_mek, 'd0000000-0000-4000-8000-000000000018', 'Brushed Flannel Work Shirt', 1500, 'piece', 6.00, 'USD', 'SE')
  returning id into r;
  insert into quotations (rfq_id, supplier_company_id, created_by, unit_price, currency, moq, production_time_days, valid_until, message)
  values (r, c_mek, s_mek, 7.10, 'USD', 500, 40, current_date + 15, 'Heavier 200 GSM flannel quoted.')
  returning id into q;
  perform public._respond_to_quotation(sofia, q, false);
  update rfqs set created_at = now() - interval '25 days' where id = r;
  update quotations set created_at = now() - interval '23 days', responded_at = now() - interval '21 days' where id = q;

  -- R10: Sofia -> Tiruppur, check shirting, accepted and confirmed
  insert into rfqs (buyer_id, supplier_company_id, product_id, product_name, quantity, unit, target_price, currency, destination_country, delivery_date)
  values (sofia, c_tir, 'd0000000-0000-4000-8000-000000000022', 'Yarn-Dyed Check Shirting', 3000, 'meter', 2.90, 'USD', 'SE', current_date + 45)
  returning id into r;
  insert into quotations (rfq_id, supplier_company_id, created_by, unit_price, currency, moq, production_time_days, valid_until)
  values (r, c_tir, s_tir, 3.05, 'USD', 1200, 35, current_date + 20)
  returning id into q;
  o := public._respond_to_quotation(sofia, q, true);
  perform public._update_order_status(s_tir, o, 'confirmed', null);
  update rfqs set created_at = now() - interval '15 days' where id = r;
  update quotations set created_at = now() - interval '13 days', responded_at = now() - interval '12 days' where id = q;
  update orders set created_at = now() - interval '12 days' where id = o;
  update order_events set created_at = now() - interval '12 days' where order_id = o and status = 'pending_confirmation';
  update order_events set created_at = now() - interval '10 days' where order_id = o and status = 'confirmed';

  -- 5. Conversations & messages --------------------------------------------------
  insert into conversations (buyer_id, supplier_company_id, product_id)
  values (lena, c_fer, 'd0000000-0000-4000-8000-000000000004') returning id into conv;
  insert into messages (conversation_id, sender_id, body, created_at) values
    (conv, lena,  'Hello Malika, we are planning our autumn basics programme. Could you share your colour card for the 220 GSM tee?', now() - interval '36 days'),
    (conv, s_fer, 'Hello Lena, thank you for reaching out. I will send the colour card and size specs today. Do you also need custom dyed colours?', now() - interval '36 days' + interval '3 hours'),
    (conv, lena,  'Four standard colours are fine for now. I have just submitted an RFQ for 5,000 pieces.', now() - interval '34 days'),
    (conv, s_fer, 'Received — our quotation is on its way. The pre-production sample can be ready within 10 days of confirmation.', now() - interval '32 days'),
    (conv, s_fer, 'Quick update: cutting has started on your order. We will send photos from the production line next week.', now() - interval '12 days'),
    (conv, lena,  'Great news, thank you! Please also confirm the carton marks before packing.', now() - interval '11 days');

  insert into conversations (buyer_id, supplier_company_id, product_id)
  values (sofia, c_fer, 'd0000000-0000-4000-8000-000000000006') returning id into conv;
  insert into messages (conversation_id, sender_id, body, created_at) values
    (conv, sofia, 'Hi, we sent an RFQ for embroidered hoodies. Is 8 cm chest embroidery possible on the 320 GSM fleece?', now() - interval '19 hours'),
    (conv, s_fer, 'Hi Sofia, yes, that works well on this fabric. We are preparing the quotation now.', now() - interval '17 hours');

  insert into conversations (buyer_id, supplier_company_id, product_id)
  values (james, c_ind, 'd0000000-0000-4000-8000-000000000015') returning id into conv;
  insert into messages (conversation_id, sender_id, body, created_at) values
    (conv, james, 'Hi Bilal, can you share the container booking details once confirmed?', now() - interval '10 days'),
    (conv, s_ind, 'Hi James, the container has been loaded. Documents will follow by email.', now() - interval '8 days'),
    (conv, james, 'Thanks. We will likely reorder the pool towels for the summer season as well.', now() - interval '7 days');

  insert into conversations (buyer_id, supplier_company_id, product_id)
  values (lena, c_ana, 'd0000000-0000-4000-8000-000000000009') returning id into conv;
  insert into messages (conversation_id, sender_id, body, created_at) values
    (conv, lena,  'Hello Emre, could you share your wash standards for the stone wash?', now() - interval '3 days'),
    (conv, s_ana, 'Hello Lena, of course. I have attached a note to the quotation — physical wash standards can be couriered on request.', now() - interval '2 days');

  -- Messages from the past should not appear as unread.
  update messages set read_at = created_at + interval '1 hour' where created_at < now() - interval '1 day';

  -- 6. CRM notes, follow-ups and a manually added lead ----------------------------
  select id into cust from customers where supplier_company_id = c_fer and buyer_id = lena;
  update customers set next_follow_up = current_date + 3 where id = cust;
  insert into customer_notes (customer_id, author_id, body, created_at) values
    (cust, s_fer, 'Trial order of 2,000 tees completed on time. Customer was satisfied with quality.', now() - interval '70 days'),
    (cust, s_fer, 'Interested in a hoodie line for autumn — send fleece swatches with the next shipment.', now() - interval '11 days');

  select id into cust from customers where supplier_company_id = c_fer and buyer_id = sofia;
  update customers set next_follow_up = current_date + 1 where id = cust;
  insert into customer_notes (customer_id, author_id, body, created_at) values
    (cust, s_fer, 'Workwear distributor in the Nordics. Asked about embroidery — quote by tomorrow.', now() - interval '17 hours');

  select id into cust from customers where supplier_company_id = c_fer and buyer_id = james;
  update customers set next_follow_up = current_date + 6 where id = cust;

  insert into customers (supplier_company_id, name, company_name, country, email, status, potential_value, currency, source, last_contact_at, next_follow_up)
  values (c_fer, 'Marco Bellini', 'Bellini Moda Srl (sample)', 'IT', 'marco.bellini@demo.atlas.example', 'contacted', 18000, 'USD', 'manual', now() - interval '16 days', current_date - 2);
  insert into customer_notes (customer_id, author_id, body, created_at)
  select id, s_fer, 'Met at a trade fair. Looking for organic-certified jersey — confirm whether we can provide documentation before quoting.', now() - interval '16 days'
    from customers where supplier_company_id = c_fer and name = 'Marco Bellini';

  -- 7. Favorites and recently viewed products ------------------------------------
  insert into favorites (user_id, product_id) values
    (lena, 'd0000000-0000-4000-8000-000000000006'),
    (lena, 'd0000000-0000-4000-8000-000000000008'),
    (lena, 'd0000000-0000-4000-8000-000000000021'),
    (james, 'd0000000-0000-4000-8000-000000000012'),
    (sofia, 'd0000000-0000-4000-8000-000000000019');
  insert into product_views (user_id, product_id, viewed_at) values
    (lena, 'd0000000-0000-4000-8000-000000000009', now() - interval '3 days'),
    (lena, 'd0000000-0000-4000-8000-000000000001', now() - interval '1 day'),
    (lena, 'd0000000-0000-4000-8000-000000000006', now() - interval '5 hours'),
    (lena, 'd0000000-0000-4000-8000-000000000010', now() - interval '2 hours');

  -- Keep only the most recent notifications unread.
  update notifications set read_at = now() where created_at < now() - interval '1 second';
  update notifications n set read_at = null
   where (n.data ->> 'reference') in (
           select reference from rfqs where created_at > now() - interval '3 days')
      or n.link like '/dashboard/messages%' and n.created_at > now() - interval '1 minute'
         and exists (select 1 from messages m where m.created_at > now() - interval '1 day'
                      and n.data ->> 'conversation_id' = m.conversation_id::text);
end;
$$;

-- Summary
select
  (select count(*) from public.companies where is_demo) as demo_companies,
  (select count(*) from public.products where is_demo) as demo_products,
  (select count(*) from public.rfqs) as rfqs,
  (select count(*) from public.quotations) as quotations,
  (select count(*) from public.orders) as orders,
  (select count(*) from public.customers) as customers,
  (select count(*) from public.messages) as messages;
