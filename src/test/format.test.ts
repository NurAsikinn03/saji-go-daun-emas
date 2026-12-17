import { describe, expect, it } from "vitest";

import { formatRupiah, hitungTotal } from "@/lib/format";

describe("total pesanan", () => {
  it("adalah harga per porsi dikali jumlah tamu", () => {
    expect(hitungTotal(35000, 40)).toBe(1_400_000);
    expect(hitungTotal(85000, 120)).toBe(10_200_000);
  });

  it("nol jika jumlah tamu kosong atau tidak valid", () => {
    expect(hitungTotal(35000, 0)).toBe(0);
    expect(hitungTotal(35000, Number.NaN)).toBe(0);
  });

  it("ditampilkan dalam Rupiah", () => {
    expect(formatRupiah(1_400_000)).toBe("Rp 1.400.000");
  });
});
