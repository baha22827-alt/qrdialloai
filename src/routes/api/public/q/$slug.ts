import { createFileRoute } from "@tanstack/react-router";
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { normalizeDestination } from '@/lib/dynamic-qr';

// Public redirect for dynamic QR codes: counts the scan, then sends the visitor to the current destination.
export const Route = createFileRoute("/api/public/q/$slug")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const slug = params.slug;
        const token = new URL(request.url).searchParams.get('k');
        const missing = () => new Response('QR code introuvable', { status: 404, headers: { 'Cache-Control': 'no-store' } });
        if (!/^[a-z0-9]{4,32}$/i.test(slug) || !token || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(token)) return missing();
        // The random per-QR capability authorizes only one scan; never owner CRUD.
        const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
        const url = process.env['SUPABASE_URL'];
        if (!key || !url) return new Response('Service temporairement indisponible', { status: 503 });
        const publicClient = createClient<Database>(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { fetch: (input, init) => {
            const headers = new Headers(init?.headers);
            if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
            headers.set('apikey', key);
            return fetch(input, { ...init, headers });
          } },
        });
        const { data, error } = await publicClient.rpc('register_scan_secure', { p_slug: slug, p_token: token });
        if (error || !data) return missing();
        try {
          const destination = normalizeDestination(data);
          return new Response(null, { status: 302, headers: { Location: destination, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
        } catch { return missing(); }
      },
    },
  },
});
