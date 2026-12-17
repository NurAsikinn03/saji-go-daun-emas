import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, ChefHat, Truck } from "lucide-react";

import { Logo } from "@/components/logo";
import { PackageCard } from "@/components/package-card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { packagesQuery } from "@/lib/queries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SajiGo — Catering Acara: Undang Saja, Kami yang Masak" },
      {
        name: "description",
        content:
          "Pesan nasi kotak, tumpeng, prasmanan, snack box, dan paket acara lainnya secara online. Total dihitung otomatis dalam Rupiah.",
      },
      { property: "og:title", content: "SajiGo — Catering Acara" },
      { property: "og:description", content: "Undang Saja, Kami yang Masak." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const LANGKAH = [
  { icon: CalendarCheck, judul: "Pilih paket & tanggal", isi: "Tentukan paket, tanggal acara, dan jumlah tamu." },
  { icon: ChefHat, judul: "Kami yang masak", isi: "Dapur kami menyiapkan hidangan segar di hari acara." },
  { icon: Truck, judul: "Diantar ke lokasi", isi: "Pantau status pesanan sampai hidangan tiba." },
];

function Index() {
  const paket = useQuery(packagesQuery);
  const sesi = useQuery({
    queryKey: ["session-user"],
    queryFn: async () => (await supabase.auth.getSession()).data.session?.user.id ?? null,
  });
  const masuk = Boolean(sesi.data);

  return (
    <div className="min-h-screen bg-background">
      <header className="leaf-banner">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4">
          <Logo light />
          <Button asChild size="sm" className="bg-gold text-gold-foreground hover:bg-gold/90">
            <Link to="/auth">{masuk ? "Buka Aplikasi" : "Masuk"}</Link>
          </Button>
        </div>
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-16 text-center sm:pt-16 sm:pb-24">
          <p className="text-sm font-semibold tracking-[0.2em] text-gold uppercase">
            Catering untuk setiap acara
          </p>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl leading-tight font-semibold sm:text-6xl">
            Undang Saja, <span className="text-gold">Kami yang Masak</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-primary-foreground/80">
            Dari rapat kantor sampai syukuran keluarga. Pilih paket, isi tanggal dan jumlah tamu,
            lalu biarkan SajiGo mengurus hidangannya.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="bg-gold text-gold-foreground hover:bg-gold/90">
              <Link to="/pesan">Buat Pesanan</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <a href="#menu">Lihat Menu</a>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-16 px-4 py-12">
        <section className="grid gap-4 sm:grid-cols-3">
          {LANGKAH.map((l) => (
            <div key={l.judul} className="card-leaf p-6">
              <l.icon className="size-7 text-primary" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold">{l.judul}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{l.isi}</p>
            </div>
          ))}
        </section>

        <section id="menu" className="scroll-mt-6">
          <h2 className="text-3xl font-semibold">Paket Catering</h2>
          <p className="mt-1 text-muted-foreground">Harga per porsi, sudah termasuk pengantaran.</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {paket.isPending
              ? Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="card-leaf h-96 animate-pulse bg-muted" />
                ))
              : null}
            {paket.isError ? (
              <p className="text-destructive">Menu gagal dimuat. Muat ulang halaman ini.</p>
            ) : null}
            {paket.data?.map((p) => (
              <PackageCard key={p.id} paket={p}>
                <Button asChild>
                  <Link to="/pesan" search={{ paket: p.id }}>
                    Pesan
                  </Link>
                </Button>
              </PackageCard>
            ))}
          </div>
        </section>
      </main>

      <footer className="leaf-banner px-4 py-8 text-center text-sm text-primary-foreground/80">
        © {new Date().getFullYear()} SajiGo — Undang Saja, Kami yang Masak
      </footer>
    </div>
  );
}
