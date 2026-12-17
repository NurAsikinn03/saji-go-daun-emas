import type { ReactNode } from "react";

import type { Tables } from "@/integrations/supabase/types";
import { formatRupiah } from "@/lib/format";
import { menuImage } from "@/lib/menu-images";

export function PackageCard({ paket, children }: { paket: Tables<"packages">; children?: ReactNode }) {
  return (
    <article className="card-leaf flex flex-col overflow-hidden">
      <img
        src={menuImage(paket.image)}
        alt={`Ilustrasi ${paket.name}`}
        width={800}
        height={600}
        loading="lazy"
        className="aspect-4/3 w-full object-cover"
      />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h3 className="text-xl font-semibold">{paket.name}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{paket.description}</p>
        </div>
        <div className="mt-auto flex items-end justify-between gap-3">
          <div>
            <p className="text-lg font-bold text-primary">
              {formatRupiah(paket.price_per_guest)}
              <span className="text-sm font-medium text-muted-foreground"> / porsi</span>
            </p>
            <p className="text-xs text-muted-foreground">Minimal {paket.min_guests} tamu</p>
          </div>
          {children}
        </div>
      </div>
    </article>
  );
}
