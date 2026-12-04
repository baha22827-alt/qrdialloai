import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { ArrowLeft, Copy, Download, Pencil, QrCode, ScanLine, Trash2, Check, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { qrSvg } from "@/lib/qr";

export const Route = createFileRoute("/dynamiques")({
  head: () => ({
    meta: [
      { title: "QR codes dynamiques — QRForge" },
      { name: "description", content: "Créez des QR codes dynamiques : changez le lien à tout moment sans réimprimer, et suivez le nombre de scans." },
    ],
  }),
  component: Page,
});

type Row = { id: string; slug: string; name: string; destination: string; scans: number; created_at: string };

const inputCls = "w-full rounded-full border border-input bg-card px-5 py-2.5 text-sm outline-hidden focus:ring-2 focus:ring-primary";
const normUrl = (u: string) => (/^https?:\/\//i.test(u.trim()) ? u.trim() : `https://${u.trim()}`);
const shortUrl = (slug: string) => `${typeof window !== "undefined" ? window.location.origin : ""}/api/public/q/${slug}`;

function Page() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data: d }) => { setSession(d.session); setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-background p-4 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium"><ArrowLeft className="h-4 w-4" /> Accueil</Link>
          {session && (
            <button onClick={() => supabase.auth.signOut()} className="inline-flex items-center gap-2 text-sm text-muted-foreground"><LogOut className="h-4 w-4" /> Se déconnecter</button>
          )}
        </div>
        <div className="rounded-3xl bg-brand-deep p-6 text-primary-foreground lg:p-8">
          <div className="flex items-center gap-3"><QrCode className="h-8 w-8 text-brand" /><h1 className="text-2xl font-extrabold lg:text-3xl">QR codes dynamiques</h1></div>
          <p className="mt-2 max-w-2xl text-sm opacity-90">Imprimez votre QR code une seule fois : vous pourrez changer le lien vers lequel il mène quand vous voulez, et voir combien de fois il a été scanné.</p>
        </div>
        {!ready ? null : session ? <Dashboard /> : <AuthCard />}
      </div>
    </div>
  );
}

function AuthCard() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const res = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/dynamiques` } });
    setBusy(false);
    if (res.error) setMsg(mode === "in" ? "E-mail ou mot de passe incorrect." : res.error.message);
    else if (mode === "up" && !res.data.session) setMsg("Compte créé ! Confirmez votre adresse via l'e-mail reçu, puis connectez-vous.");
  };
  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/dynamiques" });
    if (r.error) setMsg("La connexion avec Google a échoué.");
  };

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-xl font-bold">{mode === "in" ? "Connectez-vous" : "Créez votre compte"}</h2>
      <p className="mt-1 text-sm text-muted-foreground">Un compte est nécessaire pour retrouver et modifier vos QR codes dynamiques.</p>
      <button type="button" onClick={google} className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-full border border-[#747775] bg-white px-3 py-2.5 text-sm font-medium text-[#1F1F1F]">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.170 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.780-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
        Continuer avec Google
      </button>
      <div className="my-4 text-center text-xs text-muted-foreground">ou</div>
      <form onSubmit={submit} className="space-y-3">
        <input className={inputCls} type="email" required placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={inputCls} type="password" required minLength={6} placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button disabled={busy} className="w-full rounded-full bg-primary py-3 font-bold text-primary-foreground disabled:opacity-60">{mode === "in" ? "Se connecter" : "Créer mon compte"}</button>
      </form>
      {msg && <p className="mt-3 text-sm text-muted-foreground">{msg}</p>}
      <button onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }} className="mt-4 text-sm font-medium text-primary">
        {mode === "in" ? "Pas encore de compte ? Inscrivez-vous" : "Déjà un compte ? Connectez-vous"}
      </button>
    </div>
  );
}

function Dashboard() {
  const [rows, setRows] = useState<Row[]>([]);
  const [name, setName] = useState("");
  const [dest, setDest] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    const { data } = await supabase.from("dynamic_qr").select("id,slug,name,destination,scans,created_at").order("created_at", { ascending: false });
    setRows((data as Row[]) ?? []);
  };
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    const { error } = await supabase.from("dynamic_qr").insert({ name: name.trim() || "Mon QR dynamique", destination: normUrl(dest) });
    if (error) return setErr("Impossible de créer le QR code. Réessayez.");
    setName(""); setDest(""); load();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="grid gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm md:grid-cols-[1fr_1.5fr_auto]">
        <input className={inputCls} placeholder="Nom (ex. Menu du restaurant)" value={name} onChange={(e) => setName(e.target.value)} />
        <input className={inputCls} required placeholder="Lien de destination (ex. www.monsite.com)" value={dest} onChange={(e) => setDest(e.target.value)} />
        <button className="rounded-full bg-primary px-6 py-2.5 font-bold text-primary-foreground">Créer</button>
        {err && <p className="text-sm text-destructive md:col-span-3">{err}</p>}
      </form>
      {rows.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground">Aucun QR code dynamique pour l'instant. Créez le premier ci-dessus.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">{rows.map((r) => <Card key={r.id} row={r} onChange={load} />)}</div>
      )}
    </div>
  );
}

function Card({ row, onChange }: { row: Row; onChange: () => void }) {
  const [editing, setEditing] = useState(false);
  const [dest, setDest] = useState(row.destination);
  const [copied, setCopied] = useState(false);
  const url = shortUrl(row.slug);
  const svg = useMemo(() => qrSvg(url, { fg: "#0b3d2e", bg: "#ffffff", style: "rounded", logo: null, frame: "none" }), [url]);
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  const save = async () => {
    await supabase.from("dynamic_qr").update({ destination: normUrl(dest) }).eq("id", row.id);
    setEditing(false); onChange();
  };
  const remove = async () => {
    if (!confirm("Supprimer ce QR code ? Il ne fonctionnera plus.")) return;
    await supabase.from("dynamic_qr").delete().eq("id", row.id); onChange();
  };
  const downloadPng = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = c.height = 1024;
      c.getContext("2d")!.drawImage(img, 0, 0, 1024, 1024);
      const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = `qr-${row.slug}.png`; a.click();
    };
    img.src = src;
  };

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-3xl border border-border bg-card p-4 shadow-sm">
      <img src={src} alt={`QR code ${row.name}`} className="h-28 w-28 rounded-xl border border-border" />
      <div className="min-w-0 space-y-1.5">
        <div className="truncate font-bold">{row.name}</div>
        <div className="flex items-center gap-1.5 text-sm text-primary"><ScanLine className="h-4 w-4" /> {row.scans} scan{row.scans > 1 ? "s" : ""}</div>
        {editing ? (
          <div className="flex gap-2">
            <input className={inputCls + " py-1.5"} value={dest} onChange={(e) => setDest(e.target.value)} />
            <button onClick={save} aria-label="Enregistrer" className="shrink-0 rounded-full bg-primary p-2 text-primary-foreground"><Check className="h-4 w-4" /></button>
          </div>
        ) : (
          <div className="truncate text-xs text-muted-foreground">→ {row.destination}</div>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <button onClick={() => setEditing(!editing)} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs"><Pencil className="h-3.5 w-3.5" /> Changer le lien</button>
          <button onClick={downloadPng} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs"><Download className="h-3.5 w-3.5" /> PNG</button>
          <button onClick={() => { navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs"><Copy className="h-3.5 w-3.5" /> {copied ? "Copié" : "Lien"}</button>
          <button onClick={remove} aria-label="Supprimer" className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>
    </div>
  );
}
