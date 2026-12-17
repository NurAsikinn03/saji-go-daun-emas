import ikanBakar from "@/assets/menu/ikan-bakar.jpg";
import nasiKotak from "@/assets/menu/nasi-kotak.jpg";
import prasmanan from "@/assets/menu/prasmanan.jpg";
import snackBox from "@/assets/menu/snack-box.jpg";
import tumpeng from "@/assets/menu/tumpeng.jpg";
import ulangTahun from "@/assets/menu/ulang-tahun.jpg";

export const MENU_IMAGES = [
  { key: "nasi-kotak", label: "Nasi kotak", src: nasiKotak },
  { key: "tumpeng", label: "Tumpeng", src: tumpeng },
  { key: "prasmanan", label: "Prasmanan", src: prasmanan },
  { key: "snack-box", label: "Snack box", src: snackBox },
  { key: "ulang-tahun", label: "Ulang tahun", src: ulangTahun },
  { key: "ikan-bakar", label: "Ikan bakar", src: ikanBakar },
] as const;

export function menuImage(key: string): string {
  return MENU_IMAGES.find((i) => i.key === key)?.src ?? nasiKotak;
}
