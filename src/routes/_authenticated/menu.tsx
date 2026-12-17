import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { PackageCard } from "@/components/package-card";
import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { packagesQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/menu")({
  head: () => ({
    meta: [
      { title: "Menu Paket Catering — SajiGo" },
      { name: "description", content: "Pilih paket catering SajiGo untuk acara Anda." },
      { property: "og:title", content: "Menu Paket Catering — SajiGo" },
      { property: "og:description", content: "Pilih paket catering SajiGo untuk acara Anda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(packagesQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: MenuPage,
});

function MenuPage() {
  const { data } = useSuspenseQuery(packagesQuery);
  return (
    <>
      <PageHeader title="Menu" subtitle="Pilih paket yang cocok, lalu buat pesanan untuk acara Anda." />
      {data.length === 0 ? (
        <p className="card-leaf p-8 text-center text-muted-foreground">Belum ada paket tersedia.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((p) => (
            <PackageCard key={p.id} paket={p}>
              <Button asChild>
                <Link to="/pesan" search={{ paket: p.id }}>
                  Pesan
                </Link>
              </Button>
            </PackageCard>
          ))}
        </div>
      )}
    </>
  );
}
