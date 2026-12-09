import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DayAnalysis } from '../lib/dailyAnalytics';
import { formatClock, formatDuration, formatEnergy } from '../lib/format';
import { AnalysisCard, EmptyNote, TooltipBox, hourLabel } from './AnalysisCard';

const SOLAR_COLOR = '#F59E0B';
const PEAK_COLOR = '#EA580C';
const hourTick = (h: number) => String(h).padStart(2, '0');

export function SolarHourlyCard({ analysis }: { analysis: DayAnalysis }) {
  const data = analysis.hours.map((h) => ({
    hour: h.hour,
    solarWh: h.samples > 0 ? Number(h.solarWh.toFixed(2)) : null,
    solarPeakW: h.solarPeakW !== null ? Number(h.solarPeakW.toFixed(2)) : null,
    solarAvgW: h.solarAvgW,
  }));

  return (
    <AnalysisCard title="Generación solar por hora" subtitle="Energía generada (barras) y potencia pico (línea)">
      <div style={{ width: '100%', height: 240 }}>
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="hour" interval={2} tickFormatter={hourTick} fontSize={12} />
            <YAxis yAxisId="wh" width={48} fontSize={12} tickFormatter={(v) => `${v} Wh`} />
            <YAxis yAxisId="w" orientation="right" width={44} fontSize={12} tickFormatter={(v) => `${v} W`} />
            <Tooltip
              content={({ active, payload }) => {
                const d = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined;
                if (!d) return null;
                return (
                  <TooltipBox
                    title={hourLabel(d.hour)}
                    rows={[
                      ['Energía', d.solarWh === null ? '—' : `${d.solarWh} Wh`],
                      ['Potencia prom.', d.solarAvgW === null ? '—' : `${d.solarAvgW.toFixed(2)} W`],
                      ['Potencia pico', d.solarPeakW === null ? '—' : `${d.solarPeakW} W`],
                    ]}
                  />
                );
              }}
            />
            <Bar yAxisId="wh" dataKey="solarWh" fill={SOLAR_COLOR} radius={[3, 3, 0, 0]} isAnimationActive={false} />
            <Line
              yAxisId="w"
              type="monotone"
              dataKey="solarPeakW"
              stroke={PEAK_COLOR}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </AnalysisCard>
  );
}

const MAX_LISTED_INTERVALS = 6;

export function GenerationWindowCard({ analysis, dayStartSec }: { analysis: DayAnalysis; dayStartSec: number }) {
  const { intervals, generatingSec, avgWhileGeneratingW } = analysis.solar;
  const first = intervals[0];
  const last = intervals[intervals.length - 1];

  return (
    <AnalysisCard title="Intervalos de generación" subtitle="Cuándo el panel entrega potencia (fusiona pausas menores a 5 min)">
      {!first || !last ? (
        <EmptyNote>No hubo generación solar este día.</EmptyNote>
      ) : (
        <>
          <div
            className="relative mb-1 h-5 rounded-full bg-neutral-100"
            role="img"
            aria-label="Línea de tiempo de generación solar en 24 horas"
          >
            {intervals.map((iv) => (
              <div
                key={iv.startSec}
                className="absolute top-0 h-full rounded-full"
                style={{
                  left: `${((iv.startSec - dayStartSec) / 86400) * 100}%`,
                  width: `${Math.max(0.4, ((iv.endSec - iv.startSec) / 86400) * 100)}%`,
                  backgroundColor: SOLAR_COLOR,
                }}
              />
            ))}
          </div>
          <div className="mb-4 flex justify-between text-[10px] text-neutral-400">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>24:00</span>
          </div>

          <dl className="mb-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-neutral-500">Primera generación</dt>
              <dd className="font-semibold text-neutral-900">{formatClock(first.startSec)}</dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500">Última generación</dt>
              <dd className="font-semibold text-neutral-900">{formatClock(last.endSec)}</dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500">Tiempo generando</dt>
              <dd className="font-semibold text-neutral-900">{formatDuration(generatingSec)}</dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500">Potencia prom. generando</dt>
              <dd className="font-semibold text-neutral-900">{avgWhileGeneratingW.toFixed(1)} W</dd>
            </div>
          </dl>

          <ul className="divide-y divide-neutral-100 text-sm">
            {intervals.slice(0, MAX_LISTED_INTERVALS).map((iv) => (
              <li key={iv.startSec} className="flex items-center justify-between gap-2 py-1.5">
                <span className="font-medium text-neutral-900">
                  {formatClock(iv.startSec)} – {formatClock(iv.endSec)}
                </span>
                <span className="text-xs text-neutral-500">
                  {formatDuration(iv.endSec - iv.startSec)} · {formatEnergy(iv.energyWh)} · pico {iv.peakW.toFixed(1)} W
                </span>
              </li>
            ))}
          </ul>
          {intervals.length > MAX_LISTED_INTERVALS && (
            <p className="mt-1 text-xs text-neutral-500">y {intervals.length - MAX_LISTED_INTERVALS} intervalos más</p>
          )}
        </>
      )}
    </AnalysisCard>
  );
}
