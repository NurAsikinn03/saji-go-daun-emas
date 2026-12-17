import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { GoogleButton } from "@/components/google-button";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Masuk atau Daftar — SajiGo" },
      { name: "description", content: "Masuk ke SajiGo untuk memesan catering dan memantau pesanan Anda." },
      { property: "og:title", content: "Masuk atau Daftar — SajiGo" },
      { property: "og:description", content: "Masuk ke SajiGo untuk memesan catering acara." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

// Admin masuk dengan username; akun lain memakai email.
const ADMIN_EMAIL_DOMAIN = "sajigo.app";

const masukSchema = z.object({
  identitas: z.string().trim().min(1, "Email atau username wajib diisi").max(255),
  password: z.string().min(1, "Password wajib diisi").max(72),
});

const daftarSchema = z.object({
  nama: z.string().trim().min(1, "Nama wajib diisi").max(100, "Nama maksimal 100 karakter"),
  hp: z
    .string()
    .trim()
    .min(1, "Nomor HP wajib diisi")
    .regex(/^[0-9+\-\s]{8,20}$/, "Nomor HP tidak valid"),
  email: z.string().trim().min(1, "Email wajib diisi").email("Format email tidak valid").max(255),
  password: z.string().min(6, "Password minimal 6 karakter").max(72, "Password maksimal 72 karakter"),
});

type Mode = "masuk" | "daftar";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("masuk");
  const [identitas, setIdentitas] = useState("");
  const [nama, setNama] = useState("");
  const [hp, setHp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState<{ jenis: "error" | "info"; teks: string } | null>(null);
  const [sibuk, setSibuk] = useState(false);

  const keBeranda = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { data } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
    void navigate({ to: data === true ? "/admin" : "/menu", replace: true });
  }, [navigate]);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void keBeranda();
    });
  }, [keBeranda]);

  function gantiMode(m: Mode) {
    setMode(m);
    setErrors({});
    setPesan(null);
    setPassword("");
  }

  function kumpulkanError(issues: { path: PropertyKey[]; message: string }[]) {
    const e: Record<string, string> = {};
    for (const i of issues) {
      const k = String(i.path[0] ?? "");
      if (!e[k]) e[k] = i.message;
    }
    setErrors(e);
  }

  async function handleMasuk(ev: FormEvent) {
    ev.preventDefault();
    setPesan(null);
    const hasil = masukSchema.safeParse({ identitas, password });
    if (!hasil.success) return kumpulkanError(hasil.error.issues);
    setErrors({});
    setSibuk(true);
    const id = hasil.data.identitas.toLowerCase();
    const emailMasuk = id.includes("@") ? id : `${id}@${ADMIN_EMAIL_DOMAIN}`;
    const { error } = await supabase.auth.signInWithPassword({
      email: emailMasuk,
      password: hasil.data.password,
    });
    setSibuk(false);
    if (error) {
      setPesan({
        jenis: "error",
        teks: error.message.toLowerCase().includes("not confirmed")
          ? "Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk Anda."
          : "Email/username atau password salah.",
      });
      return;
    }
    await keBeranda();
  }

  async function handleDaftar(ev: FormEvent) {
    ev.preventDefault();
    setPesan(null);
    const hasil = daftarSchema.safeParse({ nama, hp, email, password });
    if (!hasil.success) return kumpulkanError(hasil.error.issues);
    setErrors({});
    setSibuk(true);
    const { data, error } = await supabase.auth.signUp({
      email: hasil.data.email.toLowerCase(),
      password: hasil.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
        data: { full_name: hasil.data.nama, phone: hasil.data.hp },
      },
    });
    setSibuk(false);
    if (error) {
      const m = error.message.toLowerCase();
      setPesan({
        jenis: "error",
        teks: m.includes("already")
          ? "Email sudah terdaftar. Silakan masuk."
          : m.includes("weak") || m.includes("guess")
            ? "Password terlalu mudah ditebak. Gunakan password lain."
            : "Pendaftaran gagal. Coba lagi sebentar lagi.",
      });
      return;
    }
    if (data.user && data.user.identities?.length === 0) {
      setPesan({ jenis: "error", teks: "Email sudah terdaftar. Silakan masuk." });
      return;
    }
    if (data.session) {
      await keBeranda();
      return;
    }
    setPesan({
      jenis: "info",
      teks: "Pendaftaran berhasil. Buka tautan konfirmasi yang kami kirim ke email Anda, lalu masuk.",
    });
    setMode("masuk");
    setIdentitas(hasil.data.email);
    setPassword("");
  }

  async function handleGoogle() {
    setPesan(null);
    setSibuk(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.redirected) return;
    setSibuk(false);
    if (result.error) {
      setPesan({ jenis: "error", teks: "Gagal masuk dengan Google. Coba lagi." });
      return;
    }
    await keBeranda();
  }

  const salah = (k: string) =>
    errors[k] ? <p className="text-sm text-destructive">{errors[k]}</p> : null;

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <aside className="leaf-banner flex flex-col justify-between gap-8 px-6 py-8 sm:px-12 lg:py-12">
        <Link to="/">
          <Logo light />
        </Link>
        <div>
          <h1 className="text-3xl leading-tight font-semibold sm:text-5xl">
            Undang Saja, <span className="text-gold">Kami yang Masak</span>
          </h1>
          <p className="mt-4 max-w-md text-primary-foreground/80">
            Pesan catering untuk rapat, syukuran, ulang tahun, dan kumpul keluarga dalam beberapa
            langkah.
          </p>
        </div>
        <p className="hidden text-sm text-primary-foreground/60 lg:block">© SajiGo</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-10">
        <div className="card-leaf w-full max-w-md p-6 sm:p-8">
          <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1" role="tablist">
            {(["masuk", "daftar"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => gantiMode(m)}
                className={`cursor-pointer rounded-full py-2 text-sm font-semibold transition-colors ${
                  mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                }`}
              >
                {m === "masuk" ? "Masuk" : "Daftar"}
              </button>
            ))}
          </div>

          {pesan ? (
            <p
              role="alert"
              className={`mt-5 rounded-lg border px-3 py-2 text-sm ${
                pesan.jenis === "error"
                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                  : "border-gold/60 bg-accent text-accent-foreground"
              }`}
            >
              {pesan.teks}
            </p>
          ) : null}

          {mode === "masuk" ? (
            <form onSubmit={handleMasuk} noValidate className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="identitas">Email atau username</Label>
                <Input
                  id="identitas"
                  autoComplete="username"
                  value={identitas}
                  onChange={(e) => setIdentitas(e.target.value)}
                />
                {salah("identitas")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password-masuk">Password</Label>
                <Input
                  id="password-masuk"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {salah("password")}
              </div>
              <Button type="submit" className="w-full" disabled={sibuk}>
                {sibuk ? "Memproses..." : "Masuk"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleDaftar} noValidate className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="nama">Nama lengkap</Label>
                <Input id="nama" autoComplete="name" value={nama} onChange={(e) => setNama(e.target.value)} />
                {salah("nama")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hp">Nomor HP</Label>
                <Input id="hp" type="tel" autoComplete="tel" value={hp} onChange={(e) => setHp(e.target.value)} />
                {salah("hp")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {salah("email")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password-daftar">Password (minimal 6 karakter)</Label>
                <Input
                  id="password-daftar"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {salah("password")}
              </div>
              <Button type="submit" className="w-full" disabled={sibuk}>
                {sibuk ? "Memproses..." : "Daftar"}
              </Button>
            </form>
          )}

          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            atau
            <span className="h-px flex-1 bg-border" />
          </div>
          <GoogleButton onClick={handleGoogle} disabled={sibuk} />
        </div>
      </main>
    </div>
  );
}
