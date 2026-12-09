import { CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DayAnalysis } from '../lib/dailyAnalytics';
import { formatClock, formatDuration } from '../lib/format';
import { AnalysisCard, EmptyNote, TooltipBox, hourLabel } from './AnalysisCard';

const ONLINE_COLOR = '#10B981';
const OFFLINE_COLOR = '#F43F5E';
const WIFI_COLOR = '#0EA5E9';
const hourTick = (h: number) => String(h).padStart(2, '0');
const MAX_LISTED_OUTAGES = 5;

export function UptimeCard({ analysis }: { analysis: DayAnalysis }) {
  const { observedSec, onlineSec, offlineSec, uptimePct, offlineIntervals } = analysis.connectivity;

  if (observedSec <= 0 || uptimePct === null) {
    return (
      <AnalysisCard title="Disponibilidad del dispositivo">
        <EmptyNote>Sin registros para calcular la disponibilidad.</EmptyNote>
      </AnalysisCard>
    );
  }

  const pie = [
    { name: 'Online', value: onlineSec, color: ONLINE_COLOR },
    { name: 'Offline', value: offlineSec, color: OFFLINE_COLOR },
  ];
  const longest = [...offlineIntervals]
    .sort((a, b) => b.endSec - b.startSec - (a.endSec - a.startSec))
    .slice(0, MAX_LISTED_OUTAGES);

  return (
    <AnalysisCard
      title="Disponibilidad del dispositivo"
      subtitle="Online/offline desde el primer registro del día (sin telemetría por más de 60 s = offline)"
    >
      <div className="flex items-center gap-4">
        <div className="relative h-40 w-40 shrink-0">
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={pie}
                dataKey="value"
                innerRadius="62%"
                outerRadius="100%"
                startAngle={90}
                endAngle={-270}
                paddingAngle={offlineSec > 0 ? 2 : 0}
                stroke="none"
                isAnimationActive={false}
              >
                {pie.map((slice) => (
                  <Cell key={slice.name} fill={slice.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value, name) => [formatDuration(Number(value)), String(name)]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-neutral-900">{uptimePct.toFixed(1)}%</span>
            <span className="text-[11px] text-neutral-500">online</span>
          </div>
        </div>

        <ul className="space-y-2 text-sm">
          {pie.map((slice) => (
            <li key={slice.name} className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: slice.color }} />
              <span className="text-neutral-600">{slice.name}</span>
              <span className="font-semibold text-neutral-900">{formatDuration(slice.value)}</span>
            </li>
          ))}
          <li className="text-xs text-neutral-500">
            {offlineIntervals.length} {offlineIntervals.length === 1 ? 'corte' : 'cortes'}
          </li>
        </ul>
      </div>

      {longest.length > 0 && (
        <div className="mt-4">
          <p className="mb-1 text-xs font-medium text-neutral-500">Mayores cortes</p>
          <ul className="divide-y divide-neutral-100 text-sm">
            {longest.map((iv) => (
              <li key={iv.startSec} className="flex items-center justify-between py-1.5">
                <span className="font-medium text-neutral-900">
                  {formatClock(iv.startSec)} – {formatClock(iv.endSec)}
                </span>
                <span className="text-xs text-rose-600">{formatDuration(iv.endSec - iv.startSec)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </AnalysisCard>
  );
}

export function WifiCard({ analysis }: { analysis: DayAnalysis }) {
  const { goodSec, fairSec, poorSec, avg } = analysis.wifi;
  const total = goodSec + fairSec + poorSec;
  const data = analysis.hours.map((h) => ({
    hour: h.hour,
    avg: h.rssiAvg === null ? null : Number(h.rssiAvg.toFixed(1)),
    min: h.rssiMin,
  }));

  const quality = [
    { label: 'Buena (≥ -70 dBm)', sec: goodSec, color: ONLINE_COLOR },
    { label: 'Regular (-70 a -85 dBm)', sec: fairSec, color: '#F59E0B' },
    { label: 'Débil (< -85 dBm)', sec: poorSec, color: OFFLINE_COLOR },
  ];

  return (
    <AnalysisCard
      title="Señal Wi-Fi"
      subtitle={avg === null ? undefined : `Promedio del día: ${avg.toFixed(0)} dBm`}
    >
      <div style={{ width: '100%', height: 200 }}>
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="hour" interval={2} tickFormatter={hourTick} fontSize={12} />
            <YAxis domain={[-100, -30]} width={58} fontSize={12} tickFormatter={(v) => `${v} dBm`} />
            <Tooltip
              content={({ active, payload }) => {
                const d = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined;
                if (!d) return null;
                return (
                  <TooltipBox
                    title={hourLabel(d.hour)}
                    rows={[
                      ['Promedio', d.avg === null ? '—' : `${d.avg} dBm`],
                      ['Peor', d.min === null ? '—' : `${d.min} dBm`],
                    ]}
                  />
                );
              }}
            />
            <Line type="monotone" dataKey="avg" stroke={WIFI_COLOR} strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line
              type="monotone"
              dataKey="min"
              stroke={WIFI_COLOR}
              strokeWidth={1}
              strokeDasharray="4 3"
              dot={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {total > 0 && (
        <ul className="mt-3 space-y-2">
          {quality.map((q) => (
            <li key={q.label} className="text-xs">
              <div className="mb-0.5 flex justify-between text-neutral-600">
                <span>{q.label}</span>
                <span className="font-medium text-neutral-900">{((q.sec / total) * 100).toFixed(0)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-neutral-100">
                <div className="h-full rounded-full" style={{ width: `${(q.sec / total) * 100}%`, backgroundColor: q.color }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </AnalysisCard>
  );
}
