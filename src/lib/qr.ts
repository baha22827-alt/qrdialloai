import QRCode from "qrcode";

export type Style = "square" | "rounded" | "dots" | "classy";
export type Frame = "none" | "scan" | "border";

function buildModules(payload: string, ec: "M" | "H") {
  const q = QRCode.create(payload, { errorCorrectionLevel: ec });
  const n = q.modules.size;
  return { n, at: (r: number, c: number) => !!q.modules.get(r, c) };
}

function isFinder(r: number, c: number, n: number) {
  return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
}

/** SVG markup for a QR code; used both for preview and export. */
export function qrSvg(payload: string, opts: { fg: string; bg: string; style: Style; logo: string | null; frame: Frame }) {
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

