import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight, BarChart3, CalendarDays, QrCode, RefreshCw, ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { summarizeQrStatistics } from '@/lib/qr-statistics';

export function QrStatistics() {
  const [identity, setIdentity] = useState<{ userId: string | null; ready: boolean }>({ userId: null, ready: false });
  useEffect(() => {
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setIdentity({ userId: session?.user.id ?? null, ready: true });
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  const { data: rows, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ['qr-statistics', identity.userId],
    enabled: identity.ready && Boolean(identity.userId),
    queryFn: async () => {
      if (!identity.userId) throw new Error('Connexion requise.');
      const { data, error } = await supabase.from('dynamic_qr')
        .select('scans,created_at').eq('user_id', identity.userId).order('id').range(0, 999);
      if (error) throw error;
      // Fetch all pages: the Data API limits individual responses to 1,000 rows.
      const allRows = [...data];
      let page = data;
      while (page.length === 1000) {
        const result = await supabase.from('dynamic_qr').select('scans,created_at')
          .eq('user_id', identity.userId).order('id').range(allRows.length, allRows.length + 999);
        if (result.error) throw result.error;
        page = result.data;
        allRows.push(...page);
      }
      return allRows;
    },
    refetchInterval: 30000,
    refetchOnMount: 'always',
  });
  const stats = rows ? summarizeQrStatistics(rows) : null;
  const format = new Intl.NumberFormat('fr-FR');
  return <section id="statistiques" aria-labelledby="statistics-title" className="border-t border-border px-1 py-5">
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <BarChart3 className="h-6 w-6 text-primary" /><h2 id="statistics-title" className="text-lg font-bold">Vos statistiques</h2>
      <div className="ml-auto flex items-center gap-2">
        {identity.userId && <Button variant="ghost" size="icon" aria-label="Actualiser les statistiques" title="Actualiser les statistiques" disabled={isFetching} onClick={() => void refetch()}><RefreshCw className={isFetching ? 'animate-spin motion-reduce:animate-none' : ''} /></Button>}
        <Button variant="link" asChild><Link to="/dynamiques">Mes QR codes <ArrowRight className="h-4 w-4" /></Link></Button>
      </div>
    </div>
    {!identity.ready ? <p role="status" className="text-sm text-muted-foreground">Chargement…</p>
      : !identity.userId ? <Button variant="outline" asChild><Link to="/dynamiques">Se connecter pour voir mes statistiques <ArrowRight /></Link></Button>
      : isError ? <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">Impossible de charger vos statistiques.<Button variant="outline" onClick={() => void refetch()}>Réessayer</Button></div>
      : isPending || !stats ? <p role="status" className="text-sm text-muted-foreground">Chargement de vos statistiques…</p>
      : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { value: stats.codes, label: 'QR codes dynamiques', icon: QrCode, color: 'text-primary bg-primary/10' },
          { value: stats.scans, label: 'Scans enregistrés', icon: ScanLine, color: 'text-info bg-info/10' },
          { value: stats.scannedCodes, label: 'QR codes scannés', icon: BarChart3, color: 'text-violet bg-violet/10' },
          { value: stats.recentCodes, label: 'Créés ces 30 derniers jours', icon: CalendarDays, color: 'text-orange bg-orange/10' },
        ].map(item => <div key={item.label} className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-card p-4">
          <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg ${item.color}`}><item.icon className="h-7 w-7" /></span>
          <div className="min-w-0"><div className="break-all text-xl font-bold">{format.format(item.value)}</div><div className="text-sm text-muted-foreground">{item.label}</div></div>
        </div>)}
      </div>}
  </section>;
}