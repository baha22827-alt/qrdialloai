import { useEffect } from "react";

// Third-party marks injected by the site builder (Lovable and similar).
const SELECTORS = [
  "#lovable-badge",
  '[id*="lovable-badge"]',
  '[class*="lovable-badge"]',
  "[data-lovable-badge]",
  "lovable-badge",
  '[id*="gptengineer-badge"]',
  '[class*="gptengineer-badge"]',
  '[id*="gpt-engineer-badge"]',
  '[class*="gpt-engineer-badge"]',
  "gptengineer-badge",
  "gpt-engineer-badge",
  'iframe[src*="lovable.dev/badge"]',
];

function isInstalled() {
  if (typeof window === "undefined") return false;
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches === true;
  const iosStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return standalone || iosStandalone;
}

function sweep() {
  SELECTORS.forEach((selector) => {
    document.querySelectorAll<HTMLElement>(selector).forEach((element) => {
      element.style.setProperty("display", "none", "important");
    });
  });
}

export function HideForeignBadges() {
  useEffect(() => {
    if (!isInstalled()) return;

    document.documentElement.setAttribute("data-app-installed", "true");
    sweep();

    const observer = new MutationObserver(() => sweep());
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return null;
}

export default HideForeignBadges;
