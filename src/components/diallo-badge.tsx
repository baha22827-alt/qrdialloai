const BADGE_LABEL = "Diallo qr";

// Sits just above Lovable's own badge (bottom-right, ~16px from the edges).
const BOTTOM_OFFSET_PX = 72;

function QrGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M1 1h5v5H1V1Zm2 2v1h1V3H3ZM10 1h5v5h-5V1Zm2 2v1h1V3h-1ZM1 10h5v5H1v-5Zm2 2v1h1v-1H3Z" />
      <path d="M8 1h1v2H8V1Zm0 4h1v2H8V5Zm4 4h2v1h-2V9Zm3 0h1v3h-3v-1h2V9Zm-8 3h1v3H8v-3Zm3 1h1v2h-1v-2Zm2 1h1v1h-1v-1Z" />
    </svg>
  );
}

export function DialloBadge() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        right: 16,
        bottom: BOTTOM_OFFSET_PX,
        zIndex: 2147483000,
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "7px 13px 7px 8px",
        borderRadius: 999,
        background: "#0b0d10",
        color: "#ffffff",
        border: "1px solid rgba(255, 255, 255, 0.18)",
        boxShadow: "0 10px 26px rgba(0, 0, 0, 0.35)",
        fontFamily: "inherit",
        fontSize: 12.5,
        fontWeight: 600,
        letterSpacing: "0.01em",
        lineHeight: 1,
        whiteSpace: "nowrap",
        userSelect: "none",
        pointerEvents: "none",
      }}
    >
      <span
        style={{
          display: "grid",
          placeItems: "center",
          width: 20,
          height: 20,
          borderRadius: 7,
          background: "#c6f24e",
          color: "#0b0d10",
        }}
      >
        <QrGlyph />
      </span>
      {BADGE_LABEL}
    </div>
  );
}

export default DialloBadge;
