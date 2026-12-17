import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { PackageCard } from "@/components/package-card";
import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import type { Tables } from "@/integrations/supabase/types";
import { MENU_IMAGES } from "@/lib/menu-images";
import { packagesQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/admin/menu")({
  head: () => ({
    meta: [
      { title: "Kelola Menu — SajiGo" },
      { name: "description", content: "Tambah, ubah, dan hapus paket catering." },
      { property: "og:title", content: "Kelola Menu — SajiGo" },
      { property: "og:description", content: "Tambah, ubah, dan hapus paket catering." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(packagesQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: KelolaMenuPage,
});

type Paket = Tables<"packages">;
type FormState = { nama: string; deskripsi: string; harga: string; minTamu: string; gambar: string };

const KOSONG: FormState = { nama: "", deskripsi: "", harga: "", minTamu: "", gambar: "nasi-kotak" };

const angka = (pesanKosong: string, pesanSalah: string, maks: number) =>
  z
    .string()
    .trim()
    .min(1, pesanKosong)
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) > 0 && Number(v) <= maks), pesanSalah);

const paketSchema = z.object({
  nama: z.string().trim().min(1, "Nama paket wajib diisi").max(80, "Nama maksimal 80 karakter"),
  deskripsi: z.string().trim().min(1, "Deskripsi wajib diisi").max(300, "Deskripsi maksimal 300 karakter"),
  harga: angka("Harga wajib diisi", "Harga harus angka lebih dari 0", 100_000_000),
  minTamu: angka("Minimal tamu wajib diisi", "Minimal tamu harus angka lebih dari 0", 10_000),
  gambar: z.string().min(1),
});

function KelolaMenuPage() {
  const { data } = useSuspenseQuery(packagesQuery);
  const queryClient = useQueryClient();
  const [buka, setBuka] = useState(false);
  const [edit, setEdit] = useState<Paket | null>(null);
  const [form, setForm] = useState<FormState>(KOSONG);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hapus, setHapus] = useState<Paket | null>(null);

  const segarkan = () => queryClient.invalidateQueries({ queryKey: ["packages"] });

  const simpan = useMutation({
    mutationFn: async (v: { id: string | null; nilai: z.infer<typeof paketSchema> }) => {
      const row = {
        name: v.nilai.nama,
        description: v.nilai.deskripsi,
        price_per_guest: Number(v.nilai.harga),
        min_guests: Number(v.nilai.minTamu),
        image: v.nilai.gambar,
      };
      const { error } = v.id
        ? await supabase.from("packages").update(row).eq("id", v.id)
        : await supabase.from("packages").insert(row);
      if (error) throw error;
      return v.id ? "Paket diperbarui." : "Paket ditambahkan.";
    },
    onSuccess: async (pesan) => {
      await segarkan();
      setBuka(false);
      toast.success(pesan);
    },
    onError: () => toast.error("Paket gagal disimpan. Coba lagi."),
  });

  const buang = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("packages").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await segarkan();
      setHapus(null);
      toast.success("Paket dihapus.");
    },
    onError: () => toast.error("Paket gagal dihapus. Coba lagi."),
  });

  function bukaTambah() {
    setEdit(null);
    setForm(KOSONG);
    setErrors({});
    setBuka(true);
  }

  function bukaEdit(p: Paket) {
    setEdit(p);
    setForm({
      nama: p.name,
      deskripsi: p.description,
      harga: String(p.price_per_guest),
      minTamu: String(p.min_guests),
      gambar: p.image,
    });
    setErrors({});
    setBuka(true);
  }

  function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    const hasil = paketSchema.safeParse(form);
    if (!hasil.success) {
      const e: Record<string, string> = {};
      for (const i of hasil.error.issues) {
        const k = String(i.path[0] ?? "");
        if (!e[k]) e[k] = i.message;
      }
      setErrors(e);
      return;
    }
    setErrors({});
    simpan.mutate({ id: edit?.id ?? null, nilai: hasil.data });
  }

  const set = (k: keyof FormState) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const salah = (k: string) =>
    errors[k] ? <p className="text-sm text-destructive">{errors[k]}</p> : null;

  return (
    <>
      <PageHeader title="Kelola Menu" subtitle="Tambah, ubah, atau hapus paket catering." />
      <div className="flex justify-end">
        <Button onClick={bukaTambah}>
          <Plus />
          Tambah Paket
        </Button>
      </div>

      {data.length === 0 ? (
        <p className="card-leaf p-8 text-center text-muted-foreground">Belum ada paket.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((p) => (
            <PackageCard key={p.id} paket={p}>
              <div className="flex shrink-0 gap-2">
                <Button size="icon" variant="outline" aria-label={`Ubah ${p.name}`} onClick={() => bukaEdit(p)}>
                  <Pencil />
                </Button>
                <Button size="icon" variant="destructive" aria-label={`Hapus ${p.name}`} onClick={() => setHapus(p)}>
                  <Trash2 />
                </Button>
              </div>
            </PackageCard>
          ))}
        </div>
      )}

      <Dialog open={buka} onOpenChange={setBuka}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{edit ? "Ubah Paket" : "Tambah Paket"}</DialogTitle>
            <DialogDescription>Harga dihitung per porsi dalam Rupiah.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="p-nama">Nama paket</Label>
              <Input id="p-nama" value={form.nama} onChange={(e) => set("nama")(e.target.value)} />
              {salah("nama")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-deskripsi">Deskripsi</Label>
              <Textarea
                id="p-deskripsi"
                rows={3}
                maxLength={300}
                value={form.deskripsi}
                onChange={(e) => set("deskripsi")(e.target.value)}
              />
              {salah("deskripsi")}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-harga">Harga per porsi (Rp)</Label>
                <Input
                  id="p-harga"
                  inputMode="numeric"
                  value={form.harga}
                  onChange={(e) => set("harga")(e.target.value)}
                />
                {salah("harga")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-min">Minimal tamu</Label>
                <Input
                  id="p-min"
                  inputMode="numeric"
                  value={form.minTamu}
                  onChange={(e) => set("minTamu")(e.target.value)}
                />
                {salah("minTamu")}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-gambar">Ilustrasi</Label>
              <Select value={form.gambar} onValueChange={set("gambar")}>
                <SelectTrigger id="p-gambar" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MENU_IMAGES.map((g) => (
                    <SelectItem key={g.key} value={g.key}>
                      {g.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBuka(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={simpan.isPending}>
                {simpan.isPending ? "Menyimpan..." : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={hapus !== null} onOpenChange={(o) => (o ? null : setHapus(null))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus paket ini?</AlertDialogTitle>
            <AlertDialogDescription>
              {hapus?.name} akan dihapus dari menu. Pesanan yang sudah ada tetap tersimpan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={buang.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (hapus) buang.mutate(hapus.id);
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
