-- =============================================
-- Matritwa Marketplace – Full Database Schema
-- Run this in Supabase SQL Editor (in order)
-- =============================================

-- 1. Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- 2. PROFILES table (users / moms)
-- =============================================
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  avatar_url    TEXT DEFAULT '',
  rating        NUMERIC(3,2) DEFAULT 5.0,
  reviews_count INTEGER DEFAULT 0,
  mom_since     INTEGER DEFAULT EXTRACT(YEAR FROM NOW()),
  response_time VARCHAR(50) DEFAULT 'Usually within 1 hour',
  location      VARCHAR(255) DEFAULT '',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- =============================================
-- 3. PRODUCTS table (marketplace listings)
-- =============================================
CREATE TABLE IF NOT EXISTS products (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title          VARCHAR(255) NOT NULL,
  price          NUMERIC(10,2) NOT NULL,
  original_price NUMERIC(10,2) DEFAULT 0,
  category       VARCHAR(100) NOT NULL,
  condition      VARCHAR(50) NOT NULL,
  size           VARCHAR(50) DEFAULT '',
  age_range      VARCHAR(50) DEFAULT '',
  image_url      TEXT DEFAULT '',
  seller_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  description    TEXT DEFAULT '',
  location       VARCHAR(255) DEFAULT '',
  is_sold        BOOLEAN DEFAULT FALSE,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category   ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_is_sold     ON products(is_sold);
CREATE INDEX IF NOT EXISTS idx_products_seller_id   ON products(seller_id);
CREATE INDEX IF NOT EXISTS idx_products_created_at  ON products(created_at DESC);

-- =============================================
-- 4. FAVORITES table (user ↔ product)
-- =============================================
CREATE TABLE IF NOT EXISTS favorites (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user    ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_product ON favorites(product_id);

-- =============================================
-- 5. CONVERSATIONS table (buyer ↔ seller chat)
-- =============================================
CREATE TABLE IF NOT EXISTS conversations (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  buyer_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  seller_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_buyer  ON conversations(buyer_id);
CREATE INDEX IF NOT EXISTS idx_conversations_seller ON conversations(seller_id);

-- =============================================
-- 6. MESSAGES table (chat messages)
-- =============================================
CREATE TABLE IF NOT EXISTS messages (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  text            TEXT DEFAULT '',
  image_url       TEXT DEFAULT '',
  is_read         BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender       ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at   ON messages(created_at ASC);

-- =============================================
-- 7. OFFERS table (price negotiations)
-- =============================================
CREATE TABLE IF NOT EXISTS offers (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  buyer_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount     NUMERIC(10,2) NOT NULL,
  status     VARCHAR(20) DEFAULT 'pending',   -- pending | accepted | rejected
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_offers_product ON offers(product_id);
CREATE INDEX IF NOT EXISTS idx_offers_buyer   ON offers(buyer_id);

-- =============================================
-- 8. ROW LEVEL SECURITY (open for MVP)
-- =============================================
ALTER TABLE profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE products      ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites     ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages      ENABLE ROW LEVEL SECURITY;
ALTER TABLE offers        ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert" ON profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "profiles_update" ON profiles FOR UPDATE USING (true);

-- Products
CREATE POLICY "products_select" ON products FOR SELECT USING (true);
CREATE POLICY "products_insert" ON products FOR INSERT WITH CHECK (true);
CREATE POLICY "products_update" ON products FOR UPDATE USING (true);

-- Favorites
CREATE POLICY "favorites_select" ON favorites FOR SELECT USING (true);
CREATE POLICY "favorites_insert" ON favorites FOR INSERT WITH CHECK (true);
CREATE POLICY "favorites_delete" ON favorites FOR DELETE USING (true);

-- Conversations
CREATE POLICY "conversations_select" ON conversations FOR SELECT USING (true);
CREATE POLICY "conversations_insert" ON conversations FOR INSERT WITH CHECK (true);

-- Messages
CREATE POLICY "messages_select" ON messages FOR SELECT USING (true);
CREATE POLICY "messages_insert" ON messages FOR INSERT WITH CHECK (true);
CREATE POLICY "messages_update" ON messages FOR UPDATE USING (true);

-- Offers
CREATE POLICY "offers_select" ON offers FOR SELECT USING (true);
CREATE POLICY "offers_insert" ON offers FOR INSERT WITH CHECK (true);

-- =============================================
-- 9. ENABLE REALTIME (for chat messages)
-- =============================================
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- =============================================
-- 10. SEED DATA – Demo seller profile & products
-- =============================================
INSERT INTO profiles (id, name, email, password_hash, avatar_url, rating, reviews_count, mom_since, response_time, location)
VALUES (
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  'Sita Sharma',
  'sita@example.com',
  'demo123',
  'https://api.dicebear.com/7.x/initials/svg?seed=Sita%20Sharma&backgroundColor=7BAE7F',
  4.8, 12, 2022, 'Usually within 1 hour', 'Kathmandu'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO products (title, price, original_price, category, condition, size, age_range, image_url, seller_id, description, location)
VALUES
  ('Organic Cotton Onesie Set', 450, 899, 'clothes', 'Like New', '0-6M', '0-6 months',
   'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912794323_bbb5116c.png',
   'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
   'Soft organic cotton onesie set, worn only twice. Perfect for newborns.',
   'Kathmandu'),

  ('Wooden Stacking Toy', 350, 700, 'toys', 'Gently Used', '', '6-12 months',
   'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912786741_1c7d46de.jpg',
   'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
   'Beautiful wooden stacking rings toy, all pieces intact.',
   'Lalitpur'),

  ('Baby Carrier Wrap', 1200, 2500, 'gear', 'Like New', '', '0-24 months',
   'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912794245_1d4d0d3f.jpg',
   'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
   'Ergonomic baby carrier. Used for 2 months, in excellent condition.',
   'Bhaktapur'),

  ('Maternity Nursing Pillow', 800, 1500, 'maternity', 'Gently Used', '', '',
   'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912808773_f13136d5.jpg',
   'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
   'C-shaped nursing pillow, great support for breastfeeding.',
   'Kathmandu');
