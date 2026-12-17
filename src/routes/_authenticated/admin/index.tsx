import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, ClipboardList, Hourglass, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { dashboardQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: [
      { title: "Dashboard Admin — SajiGo" },
      { name: "description", content: "Ringkasan pesanan catering SajiGo." },
      { property: "og:title", content: "Dashboard Admin — SajiGo" },
      { property: "og:description", content: "Ringkasan pesanan catering SajiGo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: DashboardPage,
});

function namaBulan(ym: string): string {
  return new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit" }).format(
    new Date(`${ym}-01T00:00:00`),
  );
}

function DashboardPage() {
  const { data } = useSuspenseQuery(dashboardQuery);
  const terdekat = data.upcoming[0];
  const grafik = data.monthly.map((m) => ({ bulan: namaBulan(m.month), Pesanan: m.count }));

  const kartu = [
    { label: "Total pesanan", nilai: String(data.total_orders), icon: ClipboardList, ket: "Semua status" },
    { label: "Nilai pesanan", nilai: formatRupiah(data.total_value), icon: Wallet, ket: "Tidak termasuk yang ditolak" },
    { label: "Pesanan menunggu", nilai: String(data.pending), icon: Hourglass, ket: "Perlu dikonfirmasi" },
    {
      label: "Acara terdekat",
      nilai: terdekat ? formatTanggal(terdekat.event_date) : "-",
      icon: CalendarClock,
      ket: terdekat ? `${terdekat.package_name} · ${terdekat.customer}` : "Belum ada acara",
    },
  ];

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Ringkasan pesanan dan acara yang akan datang." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kartu.map((k) => (
          <div key={k.label} className="card-leaf p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">{k.label}</p>
              <k.icon className="size-5 shrink-0 text-gold" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-primary">{k.nilai}</p>
            <p className="mt-1 truncate text-xs text-muted-foreground">{k.ket}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="card-leaf p-5">
          <h2 className="text-xl font-semibold">Pesanan per bulan</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={grafik} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="bulan" tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                  }}
                />
                <Bar dataKey="Pesanan" fill="var(--primary)" radius={[8, 8, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card-leaf p-5">
          <h2 className="text-xl font-semibold">Acara terdekat</h2>
          {data.upcoming.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Belum ada acara yang akan datang.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {data.upcoming.map((u) => (
                <li key={u.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{u.package_name}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {u.customer} · {u.guests} tamu
                    </p>
                  </div>
                  <p className="text-sm font-semibold whitespace-nowrap text-primary">
                    {formatTanggal(u.event_date)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
