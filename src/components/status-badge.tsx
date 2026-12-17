import { STATUS_LABEL, type OrderStatus } from "@/lib/format";
import { cn } from "@/lib/utils";

const STYLE: Record<OrderStatus, string> = {
  menunggu: "bg-accent text-accent-foreground border-gold/60",
  diterima: "bg-secondary text-secondary-foreground border-border",
  ditolak: "bg-destructive/10 text-destructive border-destructive/30",
  dimasak: "bg-gold/25 text-gold-foreground border-gold/60",
  diantar: "bg-primary/10 text-primary border-primary/30",
  selesai: "bg-primary text-primary-foreground border-primary",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        STYLE[status],
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
