import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { formatRupiah, hariIni, hitungTotal } from "@/lib/format";
import { menuImage } from "@/lib/menu-images";
import { packagesQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/pesan")({
  validateSearch: (s: Record<string, unknown>): { paket?: string } => {
    const p = s["paket"];
    return typeof p === "string" && p.length > 0 ? { paket: p } : {};
  },
  head: () => ({
    meta: [
      { title: "Buat Pesanan — SajiGo" },
      { name: "description", content: "Buat pesanan catering: pilih paket, tanggal acara, dan jumlah tamu." },
      { property: "og:title", content: "Buat Pesanan — SajiGo" },
      { property: "og:description", content: "Buat pesanan catering SajiGo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(packagesQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: PesanPage,
});

function PesanPage() {
  const { data: paketList } = useSuspenseQuery(packagesQuery);
  const { paket: paketAwal } = Route.useSearch();
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [paketId, setPaketId] = useState(
    paketList.some((p) => p.id === paketAwal) ? (paketAwal ?? "") : "",
  );
  const [tanggal, setTanggal] = useState("");
  const [tamu, setTamu] = useState("");
  const [alamat, setAlamat] = useState("");
  const [catatan, setCatatan] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const paket = paketList.find((p) => p.id === paketId);
  const jumlahTamu = Number.parseInt(tamu, 10);
  const total = paket ? hitungTotal(paket.price_per_guest, jumlahTamu) : 0;

  const simpan = useMutation({
    mutationFn: async (input: {
      package_id: string;
      event_date: string;
      guests: number;
      address: string;
      notes: string;
    }) => {
      const { error } = await supabase.from("orders").insert({ ...input, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Pesanan terkirim. Menunggu konfirmasi admin.");
      void navigate({ to: "/pesanan" });
    },
    onError: (e) => {
      toast.error(e instanceof Error && e.message ? e.message : "Pesanan gagal dikirim. Coba lagi.");
    },
  });

  function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    const min = paket?.min_guests ?? 1;
    const schema = z.object({
      paketId: z.string().min(1, "Pilih paket terlebih dahulu"),
      tanggal: z
        .string()
        .min(1, "Tanggal acara wajib diisi")
        .refine((t) => t === "" || t >= hariIni(), "Tanggal acara tidak boleh di masa lalu"),
      tamu: z
        .string()
        .min(1, "Jumlah tamu wajib diisi")
        .refine((t) => t === "" || /^\d+$/.test(t), "Jumlah tamu harus berupa angka")
        .refine((t) => !/^\d+$/.test(t) || Number(t) >= min, `Jumlah tamu minimal ${min}`)
        .refine((t) => !/^\d+$/.test(t) || Number(t) <= 10000, "Jumlah tamu maksimal 10.000"),
      alamat: z.string().trim().min(1, "Alamat wajib diisi").max(500, "Alamat maksimal 500 karakter"),
      catatan: z.string().trim().max(1000, "Catatan maksimal 1000 karakter"),
    });
    const hasil = schema.safeParse({ paketId, tanggal, tamu, alamat, catatan });
    if (!hasil.success) {
      const e: Record<string, string> = {};
      for (const i of hasil.error.issues) {
        const k = String(i.path[0] ?? "");
        if (!e[k]) e[k] = i.message;
      }
      setErrors(e);
      toast.error("Lengkapi form terlebih dahulu.");
      return;
    }
    setErrors({});
    simpan.mutate({
      package_id: hasil.data.paketId,
      event_date: hasil.data.tanggal,
      guests: Number(hasil.data.tamu),
      address: hasil.data.alamat,
      notes: hasil.data.catatan,
    });
  }

  const salah = (k: string) =>
    errors[k] ? <p className="text-sm text-destructive">{errors[k]}</p> : null;

  return (
    <>
      <PageHeader title="Buat Pesanan" subtitle="Isi detail acara Anda. Total dihitung otomatis." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <form onSubmit={handleSubmit} noValidate className="card-leaf space-y-5 p-5 sm:p-7">
          <div className="space-y-1.5">
            <Label htmlFor="paket">Paket</Label>
            <Select value={paketId} onValueChange={setPaketId}>
              <SelectTrigger id="paket" className="w-full">
                <SelectValue placeholder="Pilih paket catering" />
              </SelectTrigger>
              <SelectContent>
                {paketList.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} — {formatRupiah(p.price_per_guest)}/porsi
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {salah("paketId")}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tanggal">Tanggal acara</Label>
              <Input
                id="tanggal"
                type="date"
                min={hariIni()}
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
              />
              {salah("tanggal")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tamu">Jumlah tamu</Label>
              <Input
                id="tamu"
                inputMode="numeric"
                placeholder={paket ? `Minimal ${paket.min_guests}` : "Contoh: 50"}
                value={tamu}
                onChange={(e) => setTamu(e.target.value)}
              />
              {salah("tamu")}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="alamat">Alamat acara</Label>
            <Textarea
              id="alamat"
              rows={3}
              maxLength={500}
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
            />
            {salah("alamat")}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="catatan">Catatan (opsional)</Label>
            <Textarea
              id="catatan"
              rows={3}
              maxLength={1000}
              placeholder="Contoh: tanpa pedas, tiba pukul 11.00"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
            />
            {salah("catatan")}
          </div>
          <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={simpan.isPending}>
            {simpan.isPending ? "Mengirim..." : "Kirim Pesanan"}
          </Button>
        </form>

        <aside className="card-leaf h-fit overflow-hidden lg:sticky lg:top-28">
          {paket ? (
            <img
              src={menuImage(paket.image)}
              alt={`Ilustrasi ${paket.name}`}
              width={800}
              height={600}
              className="aspect-4/3 w-full object-cover"
            />
          ) : null}
          <div className="space-y-3 p-5">
            <h2 className="text-xl font-semibold">Ringkasan</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Paket</dt>
                <dd className="text-right font-medium">{paket?.name ?? "-"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Harga per porsi</dt>
                <dd className="font-medium">{paket ? formatRupiah(paket.price_per_guest) : "-"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Jumlah tamu</dt>
                <dd className="font-medium">{jumlahTamu > 0 ? jumlahTamu : "-"}</dd>
              </div>
            </dl>
            <div className="flex items-end justify-between gap-3 border-t border-border pt-3">
              <span className="text-sm font-semibold">Total</span>
              <span data-testid="total-pesanan" className="text-2xl font-bold text-primary">
                {formatRupiah(total)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
