import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QRForge — Générateur de QR codes professionnels" },
      { name: "description", content: "Créez des QR codes pour liens, Wi-Fi, e-mails et contacts avec vos couleurs et votre logo." },
      { property: "og:title", content: "QRForge — QR codes professionnels" },
      { property: "og:description", content: "QR codes personnalisés, export PNG et SVG haute qualité." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Kind = "url" | "text" | "wifi" | "email" | "tel" | "vcard";
const KINDS: { id: Kind; label: string }[] = [
  { id: "url", label: "Lien" },
  { id: "text", label: "Texte" },
  { id: "wifi", label: "Wi-Fi" },
  { id: "email", label: "E-mail" },
  { id: "tel", label: "Téléphone" },
  { id: "vcard", label: "Carte de visite" },
];

const esc = (v: string) => v.replace(/([\\;,:"])/g, "\\$1");

function Field(props: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{props.label}</span>
      <input
        type={props.type ?? "text"}
        value={props.value}
        placeholder={props.placeholder}
        onChange={(e) => props.onChange(e.target.value)}
        className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm outline-hidden focus:ring-2 focus:ring-primary"
      />
    </label>
  );
}

function Index() {
  const [kind, setKind] = useState<Kind>("url");
  const [f, setF] = useState<Record<string, string>>({ url: "https://exemple.com", enc: "WPA" });
  const set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const g = (k: string) => f[k] ?? "";
  const [fg, setFg] = useState("#0f2e24");
  const [bg, setBg] = useState("#ffffff");
  const [ec, setEc] = useState<"L" | "M" | "Q" | "H">("M");
  const [margin, setMargin] = useState(2);
  const [logo, setLogo] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const payload = useMemo(() => {
    switch (kind) {
      case "url": return g("url");
      case "text": return g("text");
      case "wifi": return `WIFI:T:${g("enc")};S:${esc(g("ssid"))};P:${esc(g("pass"))};;`;
      case "email": return `mailto:${g("to")}?subject=${encodeURIComponent(g("subject"))}&body=${encodeURIComponent(g("body"))}`;
      case "tel": return `tel:${g("tel")}`;
      case "vcard":
        return ["BEGIN:VCARD", "VERSION:3.0", `N:${esc(g("last"))};${esc(g("first"))}`, `FN:${esc(`${g("first")} ${g("last")}`.trim())}`,
          g("org") && `ORG:${esc(g("org"))}`, g("vtel") && `TEL:${g("vtel")}`, g("vmail") && `EMAIL:${g("vmail")}`, g("site") && `URL:${g("site")}`, "END:VCARD"]
          .filter(Boolean).join("\n");
    }
  }, [kind, f]);

  const effectiveEc = logo ? "H" : ec;
  const empty = !payload.trim() || payload === "tel:";

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || empty) return;
    let cancelled = false;
    QRCode.toCanvas(c, payload, { width: 1024, margin, errorCorrectionLevel: effectiveEc, color: { dark: fg, light: bg } })
      .then(() => {
        if (!logo || cancelled) return;
        const img = new Image();
        img.onload = () => {
          const ctx = c.getContext("2d");
          if (!ctx || cancelled) return;
          const s = c.width * 0.22, x = (c.width - s) / 2, pad = s * 0.12;
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.roundRect(x - pad, x - pad, s + pad * 2, s + pad * 2, pad * 1.5);
          ctx.fill();
          ctx.drawImage(img, x, x, s, s);
        };
        img.src = logo;
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [payload, fg, bg, effectiveEc, margin, logo, empty]);

  const download = (href: string, ext: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = `qrcode.${ext}`;
    a.click();
  };
  const downloadPng = () => canvasRef.current && download(canvasRef.current.toDataURL("image/png"), "png");
  const downloadSvg = async () => {
    let svg = await QRCode.toString(payload, { type: "svg", margin, errorCorrectionLevel: effectiveEc, color: { dark: fg, light: bg } });
    if (logo) {
      const m = /viewBox="0 0 (\d+) /.exec(svg);
      const n = Number(m?.[1] ?? 0), s = n * 0.22, x = (n - s) / 2, p = s * 0.12;
      svg = svg.replace("</svg>", `<rect x="${x - p}" y="${x - p}" width="${s + 2 * p}" height="${s + 2 * p}" rx="${p * 1.5}" fill="${bg}"/><image href="${logo}" x="${x}" y="${x}" width="${s}" height="${s}"/></svg>`);
    }
    download(URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })), "svg");
  };

  const onLogo = (file?: File) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => setLogo(String(r.result));
    r.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-5 py-4">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground font-bold">Q</div>
          <span className="text-lg font-semibold tracking-tight">QRForge</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">QR codes professionnels, à vos couleurs.</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">Liens, Wi-Fi, contacts : personnalisez, ajoutez votre logo et téléchargez en haute qualité.</p>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
          <section className="space-y-6 rounded-2xl border border-border bg-card p-6">
            <div className="flex flex-wrap gap-2">
              {KINDS.map((k) => (
                <button key={k.id} onClick={() => setKind(k.id)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${kind === k.id ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-muted"}`}>
                  {k.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {kind === "url" && <div className="sm:col-span-2"><Field label="Adresse du site" value={g("url")} onChange={set("url")} placeholder="https://" /></div>}
              {kind === "text" && (
                <label className="block sm:col-span-2"><span className="mb-1.5 block text-sm font-medium">Texte</span>
                  <textarea rows={4} value={g("text")} onChange={(e) => set("text")(e.target.value)} className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm outline-hidden focus:ring-2 focus:ring-primary" /></label>
              )}
              {kind === "wifi" && (<>
                <Field label="Nom du réseau" value={g("ssid")} onChange={set("ssid")} />
                <Field label="Mot de passe" value={g("pass")} onChange={set("pass")} />
                <label className="block"><span className="mb-1.5 block text-sm font-medium">Sécurité</span>
                  <select value={g("enc")} onChange={(e) => set("enc")(e.target.value)} className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm">
                    <option value="WPA">WPA/WPA2</option><option value="WEP">WEP</option><option value="nopass">Aucune</option>
                  </select></label>
              </>)}
              {kind === "email" && (<>
                <Field label="Destinataire" type="email" value={g("to")} onChange={set("to")} />
                <Field label="Objet" value={g("subject")} onChange={set("subject")} />
                <div className="sm:col-span-2"><Field label="Message" value={g("body")} onChange={set("body")} /></div>
              </>)}
              {kind === "tel" && <Field label="Numéro" type="tel" value={g("tel")} onChange={set("tel")} placeholder="+33 6 12 34 56 78" />}
              {kind === "vcard" && (<>
                <Field label="Prénom" value={g("first")} onChange={set("first")} />
                <Field label="Nom" value={g("last")} onChange={set("last")} />
                <Field label="Entreprise" value={g("org")} onChange={set("org")} />
                <Field label="Téléphone" type="tel" value={g("vtel")} onChange={set("vtel")} />
                <Field label="E-mail" type="email" value={g("vmail")} onChange={set("vmail")} />
                <Field label="Site web" value={g("site")} onChange={set("site")} />
              </>)}
            </div>

            <hr className="border-border" />
            <h2 className="font-semibold">Apparence</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex items-center gap-3 text-sm font-medium"><input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-10 w-12 cursor-pointer rounded border border-input" />Couleur du code</label>
              <label className="flex items-center gap-3 text-sm font-medium"><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-10 w-12 cursor-pointer rounded border border-input" />Couleur du fond</label>
              <label className="block text-sm font-medium">Marge : {margin}
                <input type="range" min={0} max={8} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="mt-2 w-full accent-primary" /></label>
              <label className="block text-sm font-medium">Robustesse
                <select value={effectiveEc} disabled={!!logo} onChange={(e) => setEc(e.target.value as typeof ec)} className="mt-1.5 w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm">
                  <option value="L">Basse (7 %)</option><option value="M">Moyenne (15 %)</option><option value="Q">Élevée (25 %)</option><option value="H">Maximale (30 %)</option>
                </select></label>
              <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                <label className="cursor-pointer rounded-lg border border-input px-4 py-2 text-sm font-medium hover:bg-muted">
                  {logo ? "Changer le logo" : "Ajouter un logo"}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => onLogo(e.target.files?.[0])} />
                </label>
                {logo && <button onClick={() => setLogo(null)} className="text-sm text-muted-foreground underline">Retirer</button>}
              </div>
            </div>
          </section>

          <aside className="lg:sticky lg:top-6 h-fit rounded-2xl border border-border bg-card p-6">
            <div className="aspect-square w-full overflow-hidden rounded-xl bg-muted">
              {empty ? <div className="grid h-full place-items-center text-sm text-muted-foreground">Remplissez le contenu</div>
                : <canvas ref={canvasRef} aria-label="Aperçu du QR code" className="h-full! w-full!" />}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button disabled={empty} onClick={downloadPng} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">Télécharger PNG</button>
              <button disabled={empty} onClick={downloadSvg} className="rounded-lg border border-input px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-50">Télécharger SVG</button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">PNG 1024 px, SVG vectoriel pour l'impression.</p>
          </aside>
        </div>
      </main>
    </div>
  );
}
