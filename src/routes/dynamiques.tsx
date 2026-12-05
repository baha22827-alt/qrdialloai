import { createFileRoute, Link } from '@tanstack/react-router';
import { Suspense, useEffect, useMemo, useState, type FormEvent } from 'react';
import { queryOptions, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { ArrowLeft, Copy, Download, Pencil, QrCode, ScanLine, Trash2, Check, LogOut, Plus, RefreshCw } from 'lucide-react';
import { LovableMark } from '@lovable.dev/cloud-auth-js/react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable/index';
import { qrSvg } from '@/lib/qr';
import { dynamicQrUrl, normalizeDestination } from '@/lib/dynamic-qr';

export const Route = createFileRoute('/dynamiques')({
  head: () => ({ meta: [
    { title: 'QR codes dynamiques — QRForge' },
    { name: 'description', content: 'Créez et gérez vos QR codes dynamiques avec QRForge : liens modifiables, export PNG et SVG, et nombre de scans.' },
    { property: 'og:title', content: 'QRForge — Mes QR codes dynamiques' },
    { property: 'og:description', content: 'Vos liens modifiables et vos scans au même endroit.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Page,
  errorComponent: () => <div className="p-6">Impossible de charger vos QR codes. <Button onClick={() => window.location.reload()}>Réessayer</Button></div>,
});

const inputCls = 'w-full min-w-0 rounded-lg border border-input bg-card px-4 py-2.5 text-sm outline-hidden focus:ring-2 focus:ring-primary';
const rowsOptions = (userId: string) => queryOptions({
  queryKey: ['dynamic-qr', userId],
  queryFn: async () => {
    const { data, error } = await supabase.from('dynamic_qr').select('id,slug,scan_token,name,destination,scans,created_at').order('created_at', { ascending: false });
    if (error) throw new Error('Impossible de charger les QR codes.');
    return data;
  },
});
type Row = {
  id: string; slug: string; scan_token: string; name: string; destination: string; scans: number; created_at: string;
};

function Page() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const qc = useQueryClient();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, value) => {
      setSession(value); setReady(true);
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
    });
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  return <div className="min-h-screen bg-background p-4 lg:p-8"><div className="mx-auto max-w-5xl space-y-6">
    <header className="flex items-center justify-between gap-3">
      <Button variant="ghost" asChild><Link to="/"><ArrowLeft /> Accueil</Link></Button>
      {session && <Button variant="ghost" onClick={async () => { await supabase.auth.signOut(); qc.removeQueries({ queryKey: ['dynamic-qr'] }); }} title="Se déconnecter"><LogOut /><span className="hidden sm:inline">Se déconnecter</span></Button>}
    </header>
    <div className="border-b border-border pb-6">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary"><QrCode /> QRForge</div>
      <h1 className="text-2xl font-extrabold lg:text-3xl">Mes QR codes dynamiques</h1>
      {session && <p className="mt-2 truncate text-sm text-muted-foreground">{session.user.email}</p>}
    </div>
    {!ready ? <p role="status">Chargement…</p> : recovery && session ? <RecoveryForm onComplete={() => setRecovery(false)} /> : session ? <Suspense fallback={<p role="status">Chargement de vos QR codes…</p>}><Dashboard userId={session.user.id} /></Suspense> : <AuthCard />}
  </div></div>;
}

function RecoveryForm({ onComplete }: { onComplete: () => void }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return <form className="mx-auto max-w-md space-y-4" onSubmit={async e => {
    e.preventDefault(); setBusy(true); setError(false);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(true); else onComplete();
  }}>
    <h2 className="text-xl font-bold">Nouveau mot de passe</h2>
    <label className="block space-y-1 text-sm"><span>Mot de passe</span><input className={inputCls} type="password" autoComplete="new-password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} /></label>
    <Button type="submit" disabled={busy}>Enregistrer le mot de passe</Button>
    {error && <p role="alert" className="text-sm text-destructive">Impossible de changer le mot de passe. Réessayez.</p>}
  </form>;
}

function AuthCard() {
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/dynamiques` });
        if (error) throw error;
        setMsg('Si cette adresse possède un compte, un lien de récupération vous a été envoyé.');
      } else {
        const result = mode === 'in' ? await supabase.auth.signInWithPassword({ email, password }) : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/dynamiques` } });
        if (result.error) throw result.error;
        if (mode === 'up' && !result.data.session) setMsg('Confirmez votre adresse avec le lien reçu par e-mail, puis connectez-vous.');
      }
    } catch { setMsg(mode === 'in' ? 'Connexion impossible. Vérifiez votre e-mail et votre mot de passe.' : 'Cette opération a échoué. Vérifiez vos informations puis réessayez.'); }
    finally { setBusy(false); }
  };
  const social = async (provider: 'google' | 'lovable') => {
    const r = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/dynamiques` });
    if (r.error) setMsg('La connexion a échoué. Réessayez.');
  };
  return <div className="mx-auto max-w-md space-y-4 py-2">
    <h2 className="text-xl font-bold">{mode === 'in' ? 'Connectez-vous' : mode === 'up' ? 'Créez votre compte' : 'Mot de passe oublié'}</h2>
    {mode !== 'reset' && <div className="space-y-2">
      <Button variant="outline" type="button" onClick={() => social('google')} className="google-sign-in h-11 w-full">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg> Continuer avec Google
      </Button>
      <Button variant="outline" type="button" className="h-11 w-full" onClick={() => social('lovable')}><LovableMark /> Continuer avec Lovable</Button>
      <div className="pt-2 text-center text-xs text-muted-foreground">ou avec votre e-mail</div>
    </div>}
    <form onSubmit={submit} className="space-y-3">
      <label className="block space-y-1 text-sm"><span>E-mail</span><input className={inputCls} type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      {mode !== 'reset' && <label className="block space-y-1 text-sm"><span>Mot de passe</span><input className={inputCls} type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required minLength={6} value={password} onChange={e => setPassword(e.target.value)} /></label>}
      <Button type="submit" disabled={busy} className="h-11 w-full">{busy ? 'Veuillez patienter…' : mode === 'in' ? 'Se connecter' : mode === 'up' ? 'Créer mon compte' : 'Envoyer le lien'}</Button>
    </form>
    {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
    <div className="flex flex-col items-start gap-1">
      <Button variant="link" className="h-auto whitespace-normal px-0 text-left" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null); }}>{mode === 'in' ? 'Pas encore de compte ? Inscrivez-vous' : 'Retour à la connexion'}</Button>
      {mode === 'in' && <Button variant="link" className="h-auto px-0" onClick={() => setMode('reset')}>Mot de passe oublié ?</Button>}
    </div>
  </div>;
}

function Dashboard({ userId }: { userId: string }) {
  const { data: rows } = useSuspenseQuery(rowsOptions(userId));
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [dest, setDest] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => { void qc.invalidateQueries({ queryKey: ['dynamic-qr', userId] }); };
  const create = async (e: FormEvent) => {
    e.preventDefault(); setErr(null); setBusy(true);
    try {
      const { error } = await supabase.from('dynamic_qr').insert({ name: name.trim() || 'Mon QR dynamique', destination: normalizeDestination(dest) });
      if (error) throw new Error('Impossible de créer le QR code. Réessayez.');
      setName(''); setDest(''); load();
    } catch (error) { setErr(error instanceof Error ? error.message : 'La création a échoué.'); }
    finally { setBusy(false); }
  };
  return <div className="space-y-6">
    <form onSubmit={create} className="space-y-3 border-b border-border pb-6">
      <h2 className="text-lg font-bold">Nouveau QR dynamique</h2>
      <div className="grid gap-3 md:grid-cols-[1fr_1.5fr_auto]">
        <label className="space-y-1 text-sm"><span>Nom</span><input className={inputCls} maxLength={100} placeholder="Menu du restaurant" value={name} onChange={e => setName(e.target.value)} /></label>
        <label className="space-y-1 text-sm"><span>Lien de destination</span><input className={inputCls} required maxLength={2048} placeholder="https://monsite.com" value={dest} onChange={e => setDest(e.target.value)} /></label>
        <Button type="submit" disabled={busy} className="h-11 self-end"><Plus />{busy ? 'Création…' : 'Créer'}</Button>
      </div>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
    </form>
    <div className="flex items-center justify-between"><h2 className="font-bold">Vos QR codes · {rows.length}</h2><Button variant="ghost" size="icon" title="Actualiser les scans" aria-label="Actualiser les scans" onClick={load}><RefreshCw /></Button></div>
    {rows.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Aucun QR code dynamique pour l’instant.</p> : <div className="grid gap-4 md:grid-cols-2">{rows.map(r => <Card key={r.id} row={r} onChange={load} />)}</div>}
  </div>;
}

function Card({ row, onChange }: { row: Row; onChange: () => void }) {
  const [editing, setEditing] = useState(false);
  const [dest, setDest] = useState(row.destination);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const url = dynamicQrUrl(row.slug, row.scan_token);
  const svg = useMemo(() => {
    const tokens = getComputedStyle(document.documentElement);
    return qrSvg(url, { fg: tokens.getPropertyValue('--brand-deep').trim(), bg: tokens.getPropertyValue('--card').trim(), style: 'square', logo: null, frame: 'none' });
  }, [url]);
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const { error } = await supabase.from('dynamic_qr').update({ destination: normalizeDestination(dest) }).eq('id', row.id);
      if (error) throw new Error('Le lien n’a pas pu être modifié.');
      setEditing(false); onChange();
    } catch (error) { setErr(error instanceof Error ? error.message : 'La modification a échoué.'); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!confirm('Supprimer ce QR code ? Il ne fonctionnera plus.')) return;
    const { error } = await supabase.from('dynamic_qr').delete().eq('id', row.id);
    if (error) setErr('La suppression a échoué.'); else onChange();
  };
  const download = (href: string, ext: string) => { const a = document.createElement('a'); a.href = href; a.download = `qr-${row.slug}.${ext}`; a.click(); };
  const downloadPng = () => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1024;
      const context = canvas.getContext('2d'); if (!context) { setErr('Téléchargement indisponible.'); return; }
      context.drawImage(img, 0, 0, 1024, 1024); download(canvas.toDataURL('image/png'), 'png');
    };
    img.onerror = () => setErr('Téléchargement indisponible.'); img.src = src;
  };
  return <article className="grid grid-cols-[80px_minmax(0,1fr)] gap-4 rounded-lg border border-border bg-card p-4 sm:grid-cols-[104px_minmax(0,1fr)]">
    <img src={src} alt={`QR code ${row.name}`} className="aspect-square w-full border border-border" />
    <div className="min-w-0 space-y-2">
      <h3 className="break-words font-bold">{row.name}</h3>
      <div className="flex items-center gap-1.5 text-sm text-primary"><ScanLine className="h-4 w-4" />{row.scans} scan{row.scans > 1 ? 's' : ''}</div>
      {editing ? <form onSubmit={save} className="space-y-2"><label className="block text-xs">Nouveau lien<input aria-label="Nouveau lien" className={inputCls} required maxLength={2048} value={dest} onChange={e => setDest(e.target.value)} /></label><div className="flex flex-wrap gap-2"><Button type="submit" size="sm" disabled={busy}><Check />Enregistrer</Button><Button variant="ghost" size="sm" type="button" onClick={() => setEditing(false)}>Annuler</Button></div></form> : <p className="break-all text-xs text-muted-foreground">{row.destination}</p>}
      <div className="flex flex-wrap gap-1">
        <Button variant="outline" size="sm" onClick={() => { setDest(row.destination); setEditing(!editing); }} title="Changer le lien"><Pencil />Modifier</Button>
        <Button variant="outline" size="sm" onClick={downloadPng}><Download />PNG</Button>
        <Button variant="outline" size="sm" onClick={() => download(src, 'svg')}><Download />SVG</Button>
        <Button variant="ghost" size="icon" title={copied ? 'Lien copié' : 'Copier le lien du QR'} aria-label="Copier le lien du QR" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { setErr('Impossible de copier le lien.'); } }}>{copied ? <Check /> : <Copy />}</Button>
        <Button variant="ghost" size="icon" title="Supprimer" aria-label="Supprimer" onClick={remove} className="text-destructive"><Trash2 /></Button>
      </div>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
    </div>
  </article>;
}
