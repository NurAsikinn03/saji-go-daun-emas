import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { myOrdersQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/pesanan")({
  head: () => ({
    meta: [
      { title: "Pesanan Saya — SajiGo" },
      { name: "description", content: "Daftar pesanan catering Anda beserta statusnya." },
      { property: "og:title", content: "Pesanan Saya — SajiGo" },
      { property: "og:description", content: "Daftar pesanan catering Anda beserta statusnya." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myOrdersQuery(context.user.id)),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: PesananPage,
});

function PesananPage() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(myOrdersQuery(user.id));

  return (
    <>
      <PageHeader title="Pesanan Saya" subtitle="Pantau status setiap pesanan Anda di sini." />
      {data.length === 0 ? (
        <div className="card-leaf p-8 text-center">
          <p className="text-muted-foreground">Anda belum punya pesanan.</p>
          <Button asChild className="mt-4">
            <Link to="/pesan">Buat Pesanan</Link>
          </Button>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.map((o) => (
            <li key={o.id} className="card-leaf p-5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <h2 className="truncate text-lg font-semibold">{o.package_name}</h2>
                <StatusBadge status={o.status} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div>
                  <dt className="text-muted-foreground">Tanggal acara</dt>
                  <dd className="font-medium">{formatTanggal(o.event_date)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Jumlah tamu</dt>
                  <dd className="font-medium">{o.guests} orang</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Alamat</dt>
                  <dd className="font-medium">{o.address}</dd>
                </div>
                {o.notes ? (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Catatan</dt>
                    <dd>{o.notes}</dd>
                  </div>
                ) : null}
              </dl>
              <div className="mt-4 flex items-end justify-between gap-3 border-t border-border pt-3">
                <span className="text-xs text-muted-foreground">
                  Dipesan {formatTanggal(o.created_at)}
                </span>
                <span className="text-lg font-bold text-primary">{formatRupiah(o.total)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
