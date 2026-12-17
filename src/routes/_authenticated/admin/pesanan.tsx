import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
  formatRupiah,
  formatTanggal,
  STATUS_LABEL,
  STATUS_PROSES,
  type OrderStatus,
} from "@/lib/format";
import { allOrdersQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/admin/pesanan")({
  head: () => ({
    meta: [
      { title: "Kelola Pesanan — SajiGo" },
      { name: "description", content: "Terima, tolak, dan ubah status pesanan catering." },
      { property: "og:title", content: "Kelola Pesanan — SajiGo" },
      { property: "og:description", content: "Terima, tolak, dan ubah status pesanan catering." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(allOrdersQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: KelolaPesananPage,
});

const FILTER: ("semua" | OrderStatus)[] = [
  "semua",
  "menunggu",
  "diterima",
  "dimasak",
  "diantar",
  "selesai",
  "ditolak",
];

function KelolaPesananPage() {
  const { data } = useSuspenseQuery(allOrdersQuery);
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"semua" | OrderStatus>("semua");

  const ubah = useMutation({
    mutationFn: async (v: { id: string; status: OrderStatus }) => {
      const { error } = await supabase.from("orders").update({ status: v.status }).eq("id", v.id);
      if (error) throw error;
      return v.status;
    },
    onSuccess: async (status) => {
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(`Status pesanan diubah menjadi ${STATUS_LABEL[status]}.`);
    },
    onError: () => toast.error("Status gagal diubah. Coba lagi."),
  });

  const tampil = filter === "semua" ? data : data.filter((o) => o.status === filter);

  return (
    <>
      <PageHeader title="Kelola Pesanan" subtitle="Terima atau tolak pesanan baru, lalu perbarui statusnya." />

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Saring status">
        {FILTER.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              filter === f
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-secondary"
            }`}
          >
            {f === "semua" ? "Semua" : STATUS_LABEL[f]} (
            {f === "semua" ? data.length : data.filter((o) => o.status === f).length})
          </button>
        ))}
      </div>

      {tampil.length === 0 ? (
        <p className="card-leaf p-8 text-center text-muted-foreground">Tidak ada pesanan.</p>
      ) : (
        <ul className="space-y-4">
          {tampil.map((o) => (
            <li key={o.id} className="card-leaf p-5" data-testid="order-row">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold">{o.package_name}</h2>
                  <p className="truncate text-sm text-muted-foreground">
                    {o.profiles?.full_name || "Pelanggan"}
                    {o.profiles?.phone ? ` · ${o.profiles.phone}` : ""}
                  </p>
                </div>
                <StatusBadge status={o.status} />
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm lg:grid-cols-4">
                <div>
                  <dt className="text-muted-foreground">Tanggal acara</dt>
                  <dd className="font-medium">{formatTanggal(o.event_date)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Jumlah tamu</dt>
                  <dd className="font-medium">{o.guests} orang</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Total</dt>
                  <dd className="font-bold text-primary">{formatRupiah(o.total)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Dipesan</dt>
                  <dd className="font-medium">{formatTanggal(o.created_at)}</dd>
                </div>
                <div className="col-span-2 lg:col-span-4">
                  <dt className="text-muted-foreground">Alamat</dt>
                  <dd className="font-medium">{o.address}</dd>
                </div>
                {o.notes ? (
                  <div className="col-span-2 lg:col-span-4">
                    <dt className="text-muted-foreground">Catatan</dt>
                    <dd>{o.notes}</dd>
                  </div>
                ) : null}
              </dl>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                {o.status === "menunggu" ? (
                  <>
                    <Button
                      size="sm"
                      disabled={ubah.isPending}
                      onClick={() => ubah.mutate({ id: o.id, status: "diterima" })}
                    >
                      <Check />
                      Terima
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={ubah.isPending}
                      onClick={() => ubah.mutate({ id: o.id, status: "ditolak" })}
                    >
                      <X />
                      Tolak
                    </Button>
                  </>
                ) : o.status === "ditolak" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={ubah.isPending}
                    onClick={() => ubah.mutate({ id: o.id, status: "diterima" })}
                  >
                    Terima kembali
                  </Button>
                ) : (
                  <>
                    <span className="text-sm text-muted-foreground">Ubah status:</span>
                    <Select
                      value={o.status}
                      onValueChange={(v) => {
                        const s = STATUS_PROSES.find((x) => x === v);
                        if (s && s !== o.status) ubah.mutate({ id: o.id, status: s });
                      }}
                    >
                      <SelectTrigger className="w-40" aria-label="Ubah status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_PROSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {STATUS_LABEL[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
