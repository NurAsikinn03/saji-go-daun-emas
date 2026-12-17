import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import type { ReactNode } from "react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type NavTo = "/menu" | "/pesan" | "/pesanan" | "/admin" | "/admin/pesanan" | "/admin/menu";

const CLIENT_NAV: { to: NavTo; label: string }[] = [
  { to: "/menu", label: "Menu" },
  { to: "/pesan", label: "Buat Pesanan" },
  { to: "/pesanan", label: "Pesanan Saya" },
];

const ADMIN_NAV: { to: NavTo; label: string }[] = [
  { to: "/admin", label: "Dashboard" },
  { to: "/admin/pesanan", label: "Kelola Pesanan" },
  { to: "/admin/menu", label: "Kelola Menu" },
];

export function AppShell({
  isAdmin,
  email,
  children,
}: {
  isAdmin: boolean;
  email: string;
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const nav = isAdmin ? ADMIN_NAV : CLIENT_NAV;

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="leaf-banner sticky top-0 z-30 shadow-md">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <Link to={isAdmin ? "/admin" : "/menu"} className="min-w-0">
            <Logo light />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-56 truncate text-sm text-primary-foreground/80 sm:block">
              {isAdmin ? "Admin" : email}
            </span>
            <Button
              size="sm"
              onClick={handleSignOut}
              className="bg-gold text-gold-foreground hover:bg-gold/90"
            >
              <LogOut />
              Keluar
            </Button>
          </div>
        </div>
        <nav
          aria-label="Navigasi utama"
          className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2"
        >
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: true }}
              className="shrink-0 rounded-full px-4 py-1.5 text-sm font-medium text-primary-foreground/85 transition-colors hover:bg-primary-foreground/10"
              activeProps={{ className: "bg-primary-foreground/15 text-gold" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-8">{children}</main>
    </div>
  );
}
