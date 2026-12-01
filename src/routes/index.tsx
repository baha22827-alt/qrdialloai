import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import {
  Search, Bell, ChevronDown, ChevronUp, Home, QrCode, BarChart3, LayoutGrid, CreditCard, Settings, HelpCircle,
  Crown, ArrowRight, CheckCircle2, Link2, FileText, Wifi, MessageCircle, Phone, Mail, Grid2x2, Globe, Type,
  Palette, ImageIcon, X, Zap, Eye, Smartphone, Download, Code2, Share2, ScanLine, TrendingUp, Star,
} from "lucide-react";
import heroImg from "@/assets/qr-hero-3d.jpg";
import globeImg from "@/assets/green-globe.jpg";
import avatarImg from "@/assets/avatar-user.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QRForge — Générateur de QR codes professionnels" },
      { name: "description", content: "Créez des QR codes pour liens, Wi-Fi, WhatsApp, e-mails et contacts avec vos couleurs et votre logo." },
      { property: "og:title", content: "QRForge — QR codes professionnels" },
      { property: "og:description", content: "QR codes personnalisés, export PNG et SVG haute qualité." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Kind = "url" | "text" | "wifi" | "whatsapp" | "tel" | "email" | "vcard";
type Style = "square" | "rounded" | "dots" | "classy";
type Frame = "none" | "scan" | "border";

const esc = (v: string) => v.replace(/([\\;,:"])/g, "\\$1");

function buildModules(payload: string, ec: "M" | "H") {
  const q = QRCode.create(payload, { errorCorrectionLevel: ec });
  const n = q.modules.size;
  return { n, at: (r: number, c: number) => !!q.modules.get(r, c) };
}

function isFinder(r: number, c: number, n: number) {
  return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
}

/** SVG markup for a QR code; used both for preview and export. */
function qrSvg(payload: string, opts: { fg: string; bg: string; style: Style; logo: string | null; frame: Frame }) {
  const { n, at } = buildModules(payload, opts.logo ? "H" : "M");
  const m = 3, size = n + m * 2, label = opts.frame === "scan" ? 6 : 0;
  const parts: string[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!at(r, c) || isFinder(r, c, n)) continue;
    const x = c + m, y = r + m;
    if (opts.style === "dots") parts.push(`<circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.45"/>`);
    else if (opts.style === "rounded") parts.push(`<rect x="${x + 0.05}" y="${y + 0.05}" width="0.9" height="0.9" rx="0.35"/>`);
    else if (opts.style === "classy") parts.push(`<rect x="${x}" y="${y}" width="1" height="1" rx="0.5" ry="0.15"/>`);
    else parts.push(`<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`);
  }
  const rr = opts.style === "square" ? 0 : 1.6;
  for (const [fr, fc] of [[0, 0], [0, n - 7], [n - 7, 0]] as const) {
    const x = fc + m, y = fr + m;
    parts.push(`<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="${rr}" fill="none" stroke="${opts.fg}" stroke-width="1"/>`);
    parts.push(`<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${rr / 2}"/>`);
  }
  let logo = "";
  if (opts.logo) {
    const s = n * 0.22, x = (size - s) / 2, p = s * 0.12;
    logo = `<rect x="${x - p}" y="${x - p}" width="${s + 2 * p}" height="${s + 2 * p}" rx="${p * 2}" fill="${opts.bg}"/><image href="${opts.logo}" x="${x}" y="${x}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  const border = opts.frame === "border" ? `<rect x="0.6" y="0.6" width="${size - 1.2}" height="${size - 1.2}" rx="2" fill="none" stroke="${opts.fg}" stroke-width="0.8"/>` : "";
  const scan = label ? `<rect x="${m}" y="${size}" width="${n}" height="${label - 1.5}" rx="1.5" fill="${opts.fg}"/><text x="${size / 2}" y="${size + (label - 1.5) / 2 + 0.1}" fill="${opts.bg}" font-family="Arial, sans-serif" font-weight="700" font-size="2.2" text-anchor="middle" dominant-baseline="middle">SCANNEZ-MOI</text>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size + label}" shape-rendering="geometricPrecision"><rect width="${size}" height="${size + label}" fill="${opts.bg}"/><g fill="${opts.fg}">${parts.join("")}</g>${border}${logo}${scan}</svg>`;
}

const NAV = [
  { label: "Accueil", icon: Home }, { label: "Mes QR Codes", icon: QrCode }, { label: "Statistiques", icon: BarChart3 },
  { label: "Modèles", icon: LayoutGrid }, { label: "Abonnement", icon: CreditCard }, { label: "Paramètres", icon: Settings }, { label: "Aide", icon: HelpCircle },
];

const TILES: { kind: Kind; label: ReactNode; icon: typeof Link2; color: string }[] = [
  { kind: "url", label: <>URL<br />Site Web</>, icon: Link2, color: "text-primary" },
  { kind: "text", label: "Texte", icon: FileText, color: "text-info" },
  { kind: "wifi", label: "Wi-Fi", icon: Wifi, color: "text-info" },
  { kind: "whatsapp", label: "WhatsApp", icon: MessageCircle, color: "text-primary" },
  { kind: "tel", label: "Téléphone", icon: Phone, color: "text-info" },
  { kind: "email", label: "Email", icon: Mail, color: "text-violet" },
];

const TABS: { kind: Kind; label: string; icon: typeof Globe }[] = [
  { kind: "url", label: "URL", icon: Globe }, { kind: "text", label: "Texte", icon: Type },
  { kind: "wifi", label: "Wi-Fi", icon: Wifi }, { kind: "whatsapp", label: "WhatsApp", icon: MessageCircle },
];
const MORE: { kind: Kind; label: string }[] = [
  { kind: "tel", label: "Téléphone" }, { kind: "email", label: "Email" }, { kind: "vcard", label: "Carte de visite" },
];

const inputCls = "w-full rounded-full border border-input bg-card px-5 py-2.5 text-sm outline-hidden focus:ring-2 focus:ring-primary";

function Field(p: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{p.label}</span>
      <input type={p.type ?? "text"} value={p.value} placeholder={p.placeholder} onChange={(e) => p.onChange(e.target.value)} className={inputCls} />
    </label>
  );
}

function Index() {
  const [kind, setKind] = useState<Kind>("url");
  const [moreOpen, setMoreOpen] = useState(false);
  const [persoOpen, setPersoOpen] = useState(true);
  const [f, setF] = useState<Record<string, string>>({ url: "https://www.qrforge.com", enc: "WPA" });
  const set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const g = (k: string) => f[k] ?? "";
  const [fg, setFg] = useState("#0b3d1e");
  const [bg, setBg] = useState("#ffffff");
  const [style, setStyle] = useState<Style>("square");
  const [frame, setFrame] = useState<Frame>("none");
  const [logo, setLogo] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  const payload = useMemo(() => {
    switch (kind) {
      case "url": return g("url");
      case "text": return g("text");
      case "wifi": return g("ssid") ? `WIFI:T:${g("enc")};S:${esc(g("ssid"))};P:${esc(g("pass"))};;` : "";
      case "whatsapp": {
        const num = g("wa").replace(/\D/g, "");
        return num ? `https://wa.me/${num}${g("wamsg") ? `?text=${encodeURIComponent(g("wamsg"))}` : ""}` : "";
      }
      case "email": return g("to") ? `mailto:${g("to")}?subject=${encodeURIComponent(g("subject"))}&body=${encodeURIComponent(g("body"))}` : "";
      case "tel": return g("tel") ? `tel:${g("tel")}` : "";
      case "vcard":
        if (!g("first") && !g("last")) return "";
        return ["BEGIN:VCARD", "VERSION:3.0", `N:${esc(g("last"))};${esc(g("first"))}`, `FN:${esc(`${g("first")} ${g("last")}`.trim())}`,
          g("org") && `ORG:${esc(g("org"))}`, g("vtel") && `TEL:${g("vtel")}`, g("vmail") && `EMAIL:${g("vmail")}`, g("site") && `URL:${g("site")}`, "END:VCARD"]
          .filter(Boolean).join("\n");
    }
  }, [kind, f]);

  const empty = !payload.trim();
  const svg = useMemo(() => (empty ? "" : qrSvg(payload, { fg, bg, style, logo, frame })), [payload, fg, bg, style, logo, frame, empty]);
  const svgUrl = useMemo(() => (svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : ""), [svg]);

  useEffect(() => setCopied(false), [payload]);

  const save = (href: string, ext: string) => {
    const a = document.createElement("a");
    a.href = href; a.download = `qrcode.${ext}`; a.click();
  };
  const toPng = () => new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 1024; c.height = Math.round(1024 * (img.height / img.width));
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/png"));
    };
    img.src = svgUrl;
  });
  const downloadPng = async () => save(await toPng(), "png");
  const downloadSvg = () => save(URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })), "svg");
  const share = async () => {
    try {
      const blob = await (await fetch(await toPng())).blob();
      const file = new File([blob], "qrcode.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "Mon QR code" }); return; }
      await navigator.clipboard.writeText(payload);
      setCopied(true);
    } catch { /* partage annulé */ }
  };

  const onLogo = (file?: File) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => setLogo(String(r.result));
    r.readAsDataURL(file);
  };

  const pick = (k: Kind) => { setKind(k); setMoreOpen(false); };

  return (
    <div className="flex min-h-screen gap-6 bg-background p-3 lg:p-4">
      {/* Barre latérale */}
      <aside className="relative hidden w-56 shrink-0 flex-col overflow-hidden rounded-3xl bg-brand-deep text-primary-foreground lg:flex">
        <div className="px-5 pt-7 text-center">
          <QrCode className="mx-auto h-16 w-16" strokeWidth={1.5} />
          <div className="mt-2 text-3xl font-extrabold tracking-tight">QR<span className="text-brand">Forge</span></div>
          <div className="mt-1 text-xs italic opacity-80">Créez • Personnalisez • Partagez</div>
        </div>
        <nav className="mt-8 space-y-1 px-3">
          {NAV.map((n, i) => (
            <button key={n.label} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${i === 0 ? "bg-primary shadow-lg" : "hover:bg-primary-foreground/10"}`}>
              <n.icon className="h-5 w-5" /> {n.label}
            </button>
          ))}
        </nav>
        <div className="mx-4 mt-8 rounded-2xl border border-gold/70 p-4 text-center">
          <Crown className="mx-auto h-8 w-8 text-gold" fill="currentColor" />
          <div className="mt-1 text-xl font-bold text-gold">Passer à Pro</div>
          <p className="mt-1 text-xs opacity-90">Plus de fonctionnalités, sans limites !</p>
          <button className="mt-3 inline-flex items-center gap-1 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-gold-foreground">Voir les offres <ArrowRight className="h-3.5 w-3.5" /></button>
        </div>
        <div className="relative mt-auto h-72">
          <img src={globeImg} alt="" loading="lazy" width={816} height={816} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-x-0 bottom-6 text-center">
            <div className="text-2xl font-extrabold">QR<span className="text-brand">Forge</span></div>
            <div className="text-sm">Votre partenaire digital</div>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 space-y-5">
        {/* Barre du haut */}
        <div className="flex items-center gap-4">
          <label className="flex min-w-0 max-w-md flex-1 items-center gap-3 rounded-full border border-border bg-card px-5 py-3 shadow-sm">
            <Search className="h-5 w-5 shrink-0" />
            <input placeholder="Rechercher un QR code..." className="min-w-0 flex-1 bg-transparent text-sm outline-hidden" />
          </label>
          <div className="ml-auto flex items-center gap-5">
            <button aria-label="Notifications" className="relative">
              <Bell className="h-6 w-6" />
              <span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">2</span>
            </button>
            <div className="flex items-center gap-2">
              <span className="relative">
                <img src={avatarImg} alt="Ibrahima Diallo" width={48} height={48} className="h-11 w-11 rounded-full object-cover" />
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-brand" />
              </span>
              <span className="hidden text-sm font-medium sm:inline">Ibrahima Diallo</span>
              <ChevronDown className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Bannière */}
        <section className="relative overflow-hidden rounded-3xl bg-brand-deep text-primary-foreground">
          <img src={heroImg} alt="QR code en 3D" width={1024} height={640} fetchPriority="high" className="absolute inset-y-0 right-0 h-full w-full object-cover opacity-90 md:w-3/5" />
          <div className="absolute inset-0 bg-linear-to-r from-brand-deep via-brand-deep/90 to-transparent" />
          <div className="relative grid gap-6 p-7 md:grid-cols-[minmax(0,1fr)_auto] md:p-9">
            <div>
              <h1 className="text-5xl font-extrabold tracking-tight md:text-6xl">QR<span className="text-brand">Forge</span></h1>
              <p className="mt-3 max-w-md text-lg font-medium leading-snug md:text-xl">La solution intelligente pour créer des QR codes professionnels.</p>
              <a href="#generateur" className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-2.5 font-bold text-brand-deep">Découvrir <ArrowRight className="h-5 w-5" /></a>
            </div>
            <ul className="space-y-3 self-center">
              {["Rapide", "Sécurisé", "Personnalisable"].map((t) => (
                <li key={t} className="flex items-center gap-2 font-medium"><CheckCircle2 className="h-6 w-6 text-brand" fill="currentColor" stroke="var(--brand-deep)" />{t}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Types */}
        <section className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          {TILES.map((t) => (
            <button key={t.kind} onClick={() => pick(t.kind)}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border bg-card px-2 py-4 text-sm leading-tight shadow-sm transition-all hover:-translate-y-0.5 ${kind === t.kind ? "border-primary ring-2 ring-primary/30" : "border-border"}`}>
              <t.icon className={`h-8 w-8 ${t.color}`} strokeWidth={2.2} />
              <span className="text-center">{t.label}</span>
            </button>
          ))}
          <button onClick={() => pick("vcard")} className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border bg-card px-2 py-4 text-sm shadow-sm ${kind === "vcard" ? "border-primary ring-2 ring-primary/30" : "border-border"}`}>
            <Grid2x2 className="h-8 w-8" />
            <span className="flex items-center gap-1">Plus <ChevronDown className="h-4 w-4" /></span>
          </button>
        </section>

        <div id="generateur" className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          {/* Générateur */}
          <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <div className="flex items-center gap-3 bg-linear-to-r from-brand-dark to-primary px-6 py-4 text-primary-foreground">
              <Settings className="h-6 w-6" />
              <h2 className="text-lg font-bold">Générateur de QR Code</h2>
              <span className="ml-auto rounded-full bg-brand px-4 py-1 text-sm font-semibold">Simple &amp; Rapide</span>
            </div>
            <div className="space-y-5 p-6">
              <div className="flex flex-wrap gap-2">
                {TABS.map((t) => (
                  <button key={t.kind} onClick={() => pick(t.kind)}
                    className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium ${kind === t.kind ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-secondary"}`}>
                    <t.icon className={`h-4 w-4 ${kind === t.kind ? "" : t.kind === "whatsapp" ? "text-primary" : ""}`} />{t.label}
                  </button>
                ))}
                <div className="relative">
                  <button onClick={() => setMoreOpen((o) => !o)} className={`inline-flex items-center gap-1 rounded-full px-5 py-2 text-sm font-medium ${MORE.some((m) => m.kind === kind) ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                    {MORE.find((m) => m.kind === kind)?.label ?? "Plus"} <ChevronDown className="h-4 w-4" />
                  </button>
                  {moreOpen && (
                    <div className="absolute right-0 z-10 mt-2 w-44 overflow-hidden rounded-xl border border-border bg-popover shadow-lg">
                      {MORE.map((m) => <button key={m.kind} onClick={() => pick(m.kind)} className="block w-full px-4 py-2 text-left text-sm hover:bg-muted">{m.label}</button>)}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {kind === "url" && (
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 flex items-center gap-2 text-sm font-semibold"><Link2 className="h-5 w-5" /> Entrez l'URL</span>
                    <div className="relative">
                      <input value={g("url")} onChange={(e) => set("url")(e.target.value)} placeholder="https://" className={`${inputCls} pr-10 text-base`} />
                      {g("url") && <button aria-label="Effacer" onClick={() => set("url")("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground"><X className="h-4 w-4" /></button>}
                    </div>
                  </label>
                )}
                {kind === "text" && (
                  <label className="block sm:col-span-2"><span className="mb-1.5 block text-sm font-semibold">Texte</span>
                    <textarea rows={3} value={g("text")} onChange={(e) => set("text")(e.target.value)} className="w-full rounded-2xl border border-input bg-card px-5 py-3 text-sm outline-hidden focus:ring-2 focus:ring-primary" /></label>
                )}
                {kind === "wifi" && (<>
                  <Field label="Nom du réseau" value={g("ssid")} onChange={set("ssid")} />
                  <Field label="Mot de passe" value={g("pass")} onChange={set("pass")} />
                  <label className="block"><span className="mb-1.5 block text-sm font-semibold">Sécurité</span>
                    <select value={g("enc")} onChange={(e) => set("enc")(e.target.value)} className={inputCls}>
                      <option value="WPA">WPA/WPA2</option><option value="WEP">WEP</option><option value="nopass">Aucune</option>
                    </select></label>
                </>)}
                {kind === "whatsapp" && (<>
                  <Field label="Numéro WhatsApp" type="tel" value={g("wa")} onChange={set("wa")} placeholder="+224 620 00 00 00" />
                  <Field label="Message (optionnel)" value={g("wamsg")} onChange={set("wamsg")} />
                </>)}
                {kind === "email" && (<>
                  <Field label="Destinataire" type="email" value={g("to")} onChange={set("to")} />
                  <Field label="Objet" value={g("subject")} onChange={set("subject")} />
                  <div className="sm:col-span-2"><Field label="Message" value={g("body")} onChange={set("body")} /></div>
                </>)}
                {kind === "tel" && <Field label="Numéro" type="tel" value={g("tel")} onChange={set("tel")} placeholder="+224 620 00 00 00" />}
                {kind === "vcard" && (<>
                  <Field label="Prénom" value={g("first")} onChange={set("first")} />
                  <Field label="Nom" value={g("last")} onChange={set("last")} />
                  <Field label="Entreprise" value={g("org")} onChange={set("org")} />
                  <Field label="Téléphone" type="tel" value={g("vtel")} onChange={set("vtel")} />
                  <Field label="E-mail" type="email" value={g("vmail")} onChange={set("vmail")} />
                  <Field label="Site web" value={g("site")} onChange={set("site")} />
                </>)}
              </div>

              <div className="border-t border-border pt-4">
                <button onClick={() => setPersoOpen((o) => !o)} className="flex w-full items-center gap-2 font-bold">
                  <Palette className="h-5 w-5" /> Personnalisation {persoOpen ? <ChevronUp className="ml-auto h-5 w-5" /> : <ChevronDown className="ml-auto h-5 w-5" />}
                </button>
                {persoOpen && (
                  <div className="mt-4 space-y-5">
                    <div className="grid gap-5 sm:grid-cols-[200px_minmax(0,1fr)]">
                      <label className="flex cursor-pointer flex-col overflow-hidden rounded-xl border-2 border-dashed border-border">
                        <div className="grid h-32 place-items-center bg-muted/40">
                          {logo ? <img src={logo} alt="Logo" className="max-h-24 max-w-[70%] object-contain" />
                            : <div className="grid h-20 w-20 place-items-center rounded-full bg-brand-dark text-2xl font-extrabold text-primary-foreground">QR</div>}
                        </div>
                        <span className="flex items-center justify-center gap-2 border-t border-border py-2 text-sm"><ImageIcon className="h-4 w-4" />{logo ? "Changer le logo" : "Ajouter un logo"}</span>
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => onLogo(e.target.files?.[0])} />
                      </label>
                      <div className="space-y-3">
                        {([["Couleur principale", fg, setFg], ["Couleur d'arrière-plan", bg, setBg]] as const).map(([l, v, s]) => (
                          <label key={l} className="block"><span className="mb-1.5 block text-sm font-semibold">{l}</span>
                            <div className="flex items-center gap-3 rounded-full border border-input px-3 py-2">
                              <input type="color" value={v} onChange={(e) => s(e.target.value)} className="h-7 w-7 cursor-pointer appearance-none rounded-full border border-border bg-transparent [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-none [&::-webkit-color-swatch-wrapper]:p-0" />
                              <span className="font-mono text-sm uppercase">{v}</span>
                            </div></label>
                        ))}
                        {logo && <button onClick={() => setLogo(null)} className="text-sm text-muted-foreground underline">Retirer le logo</button>}
                      </div>
                    </div>
                    <div>
                      <div className="mb-2 text-sm font-semibold">Style du QR Code</div>
                      <div className="flex flex-wrap gap-3">
                        {(["square", "rounded", "dots", "classy"] as const).map((s) => (
                          <button key={s} aria-label={`Style ${s}`} onClick={() => setStyle(s)}
                            className={`rounded-xl border-2 bg-card p-2 ${style === s ? "border-primary" : "border-border"}`}>
                            <img alt="" className="h-12 w-12" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg("QRForge", { fg: "#111", bg: "#fff", style: s, logo: null, frame: "none" }))}`} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="block"><span className="mb-1.5 block text-sm font-semibold">Cadre</span>
                      <div className="relative">
                        <Star className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gold" fill="currentColor" />
                        <select value={frame} onChange={(e) => setFrame(e.target.value as Frame)} className={`${inputCls} appearance-none pl-12`}>
                          <option value="none">Aucun cadre</option><option value="scan">Bandeau « Scannez-moi »</option><option value="border">Bordure arrondie</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2" />
                      </div></label>
                  </div>
                )}
              </div>

              <button onClick={() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-primary to-brand-dark py-3.5 text-lg font-bold text-primary-foreground shadow-lg">
                <Zap className="h-5 w-5 text-gold" fill="currentColor" /> Générer mon QR Code <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </section>

          {/* Aperçu */}
          <aside ref={previewRef} className="h-fit overflow-hidden rounded-3xl border border-border bg-card shadow-sm xl:sticky xl:top-4">
            <div className="flex items-center gap-3 bg-linear-to-r from-brand-dark to-primary px-6 py-4 text-primary-foreground">
              <Eye className="h-6 w-6" /><h2 className="text-lg font-bold">Aperçu en temps réel</h2>
            </div>
            <div className="p-5">
              <div className="relative mx-auto aspect-square w-full max-w-[280px] p-3">
                {(["left-0 top-0 border-l-4 border-t-4 rounded-tl-xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-xl", "left-0 bottom-0 border-l-4 border-b-4 rounded-bl-xl", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-xl"]).map((c) => (
                  <span key={c} className={`absolute h-10 w-10 border-brand ${c}`} />
                ))}
                {empty ? <div className="grid h-full place-items-center text-center text-sm text-muted-foreground">Remplissez le contenu<br />pour voir votre QR code</div>
                  : <img src={svgUrl} alt="Aperçu du QR code" className="h-full w-full object-contain" />}
              </div>
              <div className="mt-3 flex justify-center">
                <span className="inline-flex items-center gap-2 rounded-full bg-brand-dark px-6 py-2 font-semibold text-primary-foreground"><Smartphone className="h-5 w-5" /> Scannez-moi !</span>
              </div>
              <div className="mt-5 space-y-3">
                {[
                  { l: "Télécharger PNG", i: Download, a: downloadPng },
                  { l: "Télécharger SVG", i: Code2, a: downloadSvg },
                  { l: copied ? "Contenu copié !" : "Partager", i: Share2, a: share },
                ].map((b) => (
                  <button key={b.l} disabled={empty} onClick={b.a} className="flex w-full items-center justify-center gap-3 rounded-full border border-border py-2.5 text-sm font-medium shadow-sm hover:bg-muted disabled:opacity-50">
                    <b.i className="h-5 w-5" /> {b.l}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>

        {/* Statistiques */}
        <section className="rounded-3xl border border-border bg-linear-to-br from-card to-secondary p-5">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" /><h2 className="text-lg font-bold">Vos statistiques</h2>
            <button className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-primary">Voir plus <ArrowRight className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { v: "12", l: "QR Codes", i: QrCode, c: "text-primary bg-primary/10" },
              { v: "8.5K", l: "Scans", i: ScanLine, c: "text-info bg-info/10" },
              { v: "+45%", l: "Croissance", i: TrendingUp, c: "text-violet bg-violet/10" },
              { v: "Plan Pro", l: "Actif", i: Crown, c: "text-orange bg-orange/10" },
            ].map((s) => (
              <div key={s.l} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4">
                <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-xl ${s.c}`}><s.i className="h-8 w-8" /></span>
                <div className="min-w-0"><div className="truncate text-xl font-bold">{s.v}</div><div className="text-sm text-muted-foreground">{s.l}</div></div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
