import { format } from 'date-fns';
import { Loader2, Share2 } from 'lucide-react';

import { useShareEvents, type ShareEvent } from '@/lib/admin-api';

export function ShareActivity({
  product,
  emptyMessage,
}: {
  product: ShareEvent['product'];
  emptyMessage: string;
}) {
  const { data: events, isLoading } = useShareEvents();

  if (isLoading) {
    return <div className="p-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  }

  const filtered = events?.filter((event) => event.product === product) ?? [];

  return (
    <div className="border border-border bg-card overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm text-left">
        <thead className="font-mono text-xs text-muted-foreground border-b border-border">
          <tr>
            <th className="p-3">Platform</th>
            <th className="p-3">Browser</th>
            <th className="p-3">Location</th>
            <th className="p-3 text-right">When</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((event) => (
            <tr key={event.id} className="border-b border-border/50 hover:bg-secondary/50" data-testid={`row-${product}-share-${event.id}`}>
              <td className="p-3"><span className="inline-flex items-center gap-2"><Share2 className="w-3 h-3 text-primary" />{event.platform}</span></td>
              <td className="p-3 font-mono text-xs text-muted-foreground">{event.browserType || '—'}</td>
              <td className="p-3 text-muted-foreground">{[event.city, event.country].filter(Boolean).join(', ') || '—'}</td>
              <td className="p-3 text-right font-mono text-xs text-muted-foreground">{format(new Date(event.sharedAt), 'MMM d, HH:mm')}</td>
            </tr>
          ))}
          {filtered.length === 0 && (
            <tr><td colSpan={4} className="p-8 text-center text-muted-foreground font-mono text-xs">{emptyMessage}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}