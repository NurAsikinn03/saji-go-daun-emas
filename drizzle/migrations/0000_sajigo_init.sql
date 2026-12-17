CREATE TYPE public.app_role AS ENUM ('admin', 'client');
CREATE TYPE public.order_status AS ENUM ('menunggu', 'diterima', 'ditolak', 'dimasak', 'diantar', 'selesai');

-- profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  full_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- user_roles
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Read own profile or admin" ON public.profiles FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

-- signup: create profile
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, email)
  VALUES (
    NEW.id,
    left(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(COALESCE(NEW.email, ''), '@', 1)), 100),
    left(COALESCE(NEW.raw_user_meta_data ->> 'phone', ''), 20),
    COALESCE(NEW.email, '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- packages
CREATE TABLE public.packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price_per_guest integer NOT NULL CHECK (price_per_guest > 0),
  min_guests integer NOT NULL DEFAULT 1 CHECK (min_guests > 0),
  image text NOT NULL DEFAULT 'nasi-kotak',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.packages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.packages TO authenticated;
GRANT ALL ON public.packages TO service_role;
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads packages" ON public.packages FOR SELECT TO anon USING (true);
CREATE POLICY "Signed-in reads packages" ON public.packages FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin adds packages" ON public.packages FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin edits packages" ON public.packages FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin deletes packages" ON public.packages FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- orders
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  package_id uuid REFERENCES public.packages(id) ON DELETE SET NULL,
  package_name text NOT NULL DEFAULT '',
  price_per_guest integer NOT NULL DEFAULT 0,
  event_date date NOT NULL,
  guests integer NOT NULL CHECK (guests > 0),
  address text NOT NULL,
  notes text NOT NULL DEFAULT '',
  total bigint NOT NULL DEFAULT 0,
  status public.order_status NOT NULL DEFAULT 'menunggu',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_created_idx ON public.orders (user_id, created_at DESC);
CREATE INDEX orders_package_id_idx ON public.orders (package_id);
CREATE INDEX orders_event_date_idx ON public.orders (event_date);
GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own orders or admin" ON public.orders FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Create own orders" ON public.orders FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Admin updates orders" ON public.orders FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

-- total is always computed from the package price; clients cannot set status or total
CREATE OR REPLACE FUNCTION public.orders_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  pkg public.packages%ROWTYPE;
BEGIN
  SELECT * INTO pkg FROM public.packages WHERE id = NEW.package_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Paket tidak ditemukan';
  END IF;
  NEW.package_name := pkg.name;
  NEW.price_per_guest := pkg.price_per_guest;
  NEW.total := pkg.price_per_guest::bigint * NEW.guests;
  IF auth.uid() IS NOT NULL THEN
    IF NEW.guests < pkg.min_guests THEN
      RAISE EXCEPTION 'Jumlah tamu minimal % untuk paket ini', pkg.min_guests;
    END IF;
    IF NEW.event_date < CURRENT_DATE THEN
      RAISE EXCEPTION 'Tanggal acara tidak boleh di masa lalu';
    END IF;
    NEW.status := 'menunggu';
    NEW.created_at := now();
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER orders_before_insert_trg
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.orders_before_insert();

-- dashboard numbers (runs with the caller's access rules)
CREATE OR REPLACE FUNCTION public.dashboard_stats()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'total_orders', (SELECT count(*) FROM orders),
    'total_value', (SELECT COALESCE(sum(total), 0) FROM orders WHERE status <> 'ditolak'),
    'pending', (SELECT count(*) FROM orders WHERE status = 'menunggu'),
    'upcoming', (
      SELECT COALESCE(jsonb_agg(u ORDER BY u.event_date), '[]'::jsonb) FROM (
        SELECT o.id, o.package_name, o.event_date, o.guests, o.status, p.full_name AS customer
        FROM orders o JOIN profiles p ON p.id = o.user_id
        WHERE o.event_date >= CURRENT_DATE AND o.status NOT IN ('ditolak', 'selesai')
        ORDER BY o.event_date LIMIT 5
      ) u
    ),
    'monthly', (
      SELECT jsonb_agg(jsonb_build_object('month', to_char(m, 'YYYY-MM'), 'count', c, 'value', v) ORDER BY m) FROM (
        SELECT m, count(o.id) AS c, COALESCE(sum(o.total), 0) AS v
        FROM generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') m
        LEFT JOIN orders o ON date_trunc('month', o.created_at) = m
        GROUP BY m
      ) s
    )
  )
$$;
REVOKE EXECUTE ON FUNCTION public.dashboard_stats() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.dashboard_stats() TO authenticated, service_role;

-- seed data
INSERT INTO public.packages (id, name, description, price_per_guest, min_guests, image, created_at) VALUES
  ('10000000-0000-0000-0000-000000000001', 'Nasi Kotak Rapat', 'Nasi putih, ayam bakar madu, tumis buncis, sambal, kerupuk, dan buah potong. Praktis untuk rapat kantor.', 35000, 20, 'nasi-kotak', '2026-06-01 08:00+07'),
  ('10000000-0000-0000-0000-000000000002', 'Tumpeng Syukuran', 'Tumpeng nasi kuning lengkap dengan ayam goreng, perkedel, urap, telur balado, dan kering tempe.', 55000, 20, 'tumpeng', '2026-06-01 08:01+07'),
  ('10000000-0000-0000-0000-000000000003', 'Prasmanan Keluarga', 'Prasmanan lengkap: rendang, ayam goreng lengkuas, capcay, sop, nasi, es buah, dan aneka kue.', 85000, 50, 'prasmanan', '2026-06-01 08:02+07'),
  ('10000000-0000-0000-0000-000000000004', 'Snack Box', 'Isi tiga kue pilihan: risoles, lemper, kue lapis, plus air mineral. Cocok untuk seminar dan arisan.', 18000, 30, 'snack-box', '2026-06-01 08:03+07'),
  ('10000000-0000-0000-0000-000000000005', 'Paket Ulang Tahun', 'Nasi kuning mini, ayam krispi, mi goreng, puding, dan kue ulang tahun untuk dibagi bersama.', 45000, 25, 'ulang-tahun', '2026-06-01 08:04+07'),
  ('10000000-0000-0000-0000-000000000006', 'Ikan Bakar Rame-Rame', 'Ikan gurame dan kakap bakar, cumi saus padang, lalapan, sambal dabu-dabu, dan nasi liwet.', 75000, 15, 'ikan-bakar', '2026-06-01 08:05+07');

INSERT INTO public.profiles (id, full_name, phone, email, created_at) VALUES
  ('20000000-0000-0000-0000-000000000001', 'Budi Santoso', '081234567801', 'budi.santoso@example.com', '2026-07-02 09:00+07'),
  ('20000000-0000-0000-0000-000000000002', 'Siti Rahmawati', '081234567802', 'siti.rahmawati@example.com', '2026-07-20 09:00+07'),
  ('20000000-0000-0000-0000-000000000003', 'Agus Wijaya', '081234567803', 'agus.wijaya@example.com', '2026-08-11 09:00+07'),
  ('20000000-0000-0000-0000-000000000004', 'Dewi Lestari', '081234567804', 'dewi.lestari@example.com', '2026-09-05 09:00+07'),
  ('20000000-0000-0000-0000-000000000005', 'Rina Kartika', '081234567805', 'rina.kartika@example.com', '2026-10-14 09:00+07');

INSERT INTO public.orders (user_id, package_id, event_date, guests, address, notes, status, created_at) VALUES
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '2026-07-18', 40, 'Jl. Sudirman No. 12, Jakarta Pusat', 'Rapat tahunan, mohon tiba pukul 11.00', 'selesai', '2026-07-05 10:00+07'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', '2026-08-17', 30, 'Jl. Melati No. 5, Depok', 'Syukuran 17 Agustus', 'selesai', '2026-08-02 14:00+07'),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', '2026-09-12', 120, 'Gedung Serbaguna Cempaka, Bekasi', 'Acara lamaran', 'selesai', '2026-08-20 09:30+07'),
  ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000004', '2026-10-03', 80, 'Kampus UI Depok, Aula FIB', 'Seminar, tanpa makanan pedas', 'selesai', '2026-09-18 16:00+07'),
  ('20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000005', '2026-11-08', 35, 'Jl. Kenanga No. 21, Tangerang', 'Ulang tahun anak ke-7', 'selesai', '2026-10-22 11:00+07'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000006', '2026-11-29', 25, 'Jl. Sudirman No. 12, Jakarta Pusat', 'Makan malam tim', 'ditolak', '2026-11-10 13:00+07'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003', '2026-12-20', 75, 'Jl. Melati No. 5, Depok', 'Arisan keluarga besar', 'dimasak', '2026-11-25 10:15+07'),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', '2026-12-22', 60, 'Kantor PT Maju Jaya, Bekasi', 'Rapat akhir tahun', 'diterima', '2026-12-03 08:45+07'),
  ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000002', '2026-12-28', 45, 'Jl. Anggrek No. 9, Bogor', 'Syukuran rumah baru', 'menunggu', '2026-12-12 15:20+07'),
  ('20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000006', '2027-01-03', 30, 'Jl. Kenanga No. 21, Tangerang', 'Kumpul tahun baru', 'menunggu', '2026-12-15 19:00+07');