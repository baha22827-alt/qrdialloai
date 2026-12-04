import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

// Public redirect for dynamic QR codes: counts the scan, then sends the visitor to the current destination.
export const Route = createFileRoute("/api/public/q/$slug")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const slug = params.slug;
        if (!/^[a-z0-9]{4,32}$/i.test(slug)) return new Response("QR code introuvable", { status: 404 });
        const { data, error } = await supabase.rpc("register_scan", { p_slug: slug });
        const dest = typeof data === "string" ? data : null;
        if (error || !dest || !/^https?:\/\//i.test(dest)) return new Response("QR code introuvable", { status: 404 });
        return new Response(null, { status: 302, headers: { Location: dest, "Cache-Control": "no-store" } });
      },
    },
  },
});
