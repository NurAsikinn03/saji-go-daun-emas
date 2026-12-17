import type { Database } from "@/integrations/supabase/types";

export type OrderStatus = Database["public"]["Enums"]["order_status"];

/** Total pesanan = harga per porsi x jumlah tamu. */
export function hitungTotal(hargaPerPorsi: number, jumlahTamu: number): number {
  if (!Number.isFinite(hargaPerPorsi) || !Number.isFinite(jumlahTamu)) return 0;
  if (hargaPerPorsi <= 0 || jumlahTamu <= 0) return 0;
  return hargaPerPorsi * Math.floor(jumlahTamu);
}

export function formatRupiah(nilai: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(nilai)}`;
}

export function formatTanggal(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(d);
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  menunggu: "Menunggu",
  diterima: "Diterima",
  ditolak: "Ditolak",
  dimasak: "Dimasak",
  diantar: "Diantar",
  selesai: "Selesai",
};

/** Status yang bisa dipilih admin setelah pesanan diterima. */
export const STATUS_PROSES: OrderStatus[] = ["diterima", "dimasak", "diantar", "selesai"];

export function hariIni(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
