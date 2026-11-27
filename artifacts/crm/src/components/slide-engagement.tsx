import { Loader2 } from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import type { AggregateSlideRow } from '@/lib/admin-api';

export function SlideEngagement({
  breakdown,
  isLoading,
  slideNames,
  title = 'Slide engagement heatmap',
}: {
  breakdown?: AggregateSlideRow[];
  isLoading: boolean;
  slideNames: string[];
  title?: string;
}) {
  if (isLoading) {
    return <div className="p-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  }

  const slides = breakdown ?? [];
  const totalInvestors = Math.max(0, ...slides.map((slide) => slide.investorCount));
  const totalTime = slides.reduce((sum, slide) => sum + slide.totalTimeSeconds, 0);
  const totalViews = slides.reduce((sum, slide) => sum + slide.viewCount, 0);
  const avgDwell = totalViews > 0 ? totalTime / totalViews : 0;
  const highThreshold = avgDwell * 1.4;
  const lowThreshold = avgDwell * 0.6;
  const chartData = [...slides]
    .sort((a, b) => b.avgTimeSeconds - a.avgTimeSeconds)
    .map((slide) => ({
      name: slideNames[slide.slideIndex] ?? `Slide ${slide.slideIndex + 1}`,
      avgTime: slide.avgTimeSeconds,
      viewCount: slide.viewCount,
      investorCount: slide.investorCount,
    }));
  const hasData = slides.some((slide) => slide.viewCount > 0);

  const barColor = (avgTime: number) => {
    if (avgTime >= highThreshold) return 'hsl(var(--primary))';
    if (avgTime <= lowThreshold && avgTime > 0) return '#ef4444';
    return '#88888855';
  };

  return (
    <div className="space-y-8">
      <div>
        <h3 className="font-mono font-bold text-sm uppercase tracking-wider mb-1 border-l-2 border-primary pl-3">{title}</h3>
        <p className="text-xs font-mono text-muted-foreground pl-4 mb-6">Average dwell time per slide across all approved investors</p>
        {!hasData ? (
          <div className="p-8 border border-border border-dashed text-center text-muted-foreground font-mono text-sm">
            No slide view data available yet. Data will appear once investors start viewing the deck.
          </div>
        ) : (
          <div className="border border-border bg-card p-6">
            <ResponsiveContainer width="100%" height={480}>
              <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 60, left: 180, bottom: 0 }}>
                <XAxis type="number" tick={{ fontSize: 11, fontFamily: 'monospace' }} tickFormatter={(value) => `${value}s`} tickLine={false} />
                <YAxis type="category" dataKey="name" width={175} tick={{ fontSize: 11, fontFamily: 'monospace' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#88888811' }} formatter={(value: number) => [`${value}s`, 'Avg dwell']} />
                <Bar dataKey="avgTime" maxBarSize={28}>
                  {chartData.map((entry, index) => <Cell key={index} fill={barColor(entry.avgTime)} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
      {hasData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Stat value={totalInvestors} label="Investors tracked" />
          <Stat value={`${Math.round(avgDwell)}s`} label="Avg dwell time" accent />
          <Stat value={chartData[0]?.name?.split(':')[0] ?? '—'} label="Most engaged slide" small />
          <Stat value={chartData.filter((slide) => slide.avgTime >= highThreshold).length} label="High-engagement slides" />
        </div>
      )}
    </div>
  );
}

function Stat({ value, label, accent, small }: { value: React.ReactNode; label: string; accent?: boolean; small?: boolean }) {
  return (
    <div className="border border-border bg-card p-4 text-center">
      <div className={`font-mono font-bold ${small ? 'text-sm py-1' : 'text-2xl'} ${accent ? 'text-primary' : ''}`}>{value}</div>
      <div className="text-xs font-mono text-muted-foreground mt-1 uppercase">{label}</div>
    </div>
  );
}