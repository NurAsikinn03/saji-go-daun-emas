import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="card-leaf mx-auto max-w-md p-8 text-center">
      <h2 className="text-xl font-semibold">Data gagal dimuat</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Periksa koneksi internet Anda, lalu coba lagi.
      </p>
      <Button
        className="mt-5"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Coba lagi
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="card-leaf mx-auto max-w-md p-8 text-center">
      <h2 className="text-xl font-semibold">Halaman tidak ditemukan</h2>
      <Button asChild className="mt-5">
        <Link to="/">Ke beranda</Link>
      </Button>
    </div>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="leaf-banner rounded-3xl px-6 py-8 sm:px-10 sm:py-10">
      <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
      {subtitle ? <p className="mt-2 max-w-2xl text-primary-foreground/80">{subtitle}</p> : null}
    </div>
  );
}
