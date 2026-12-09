import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DayAnalysis } from '../lib/dailyAnalytics';
import { AnalysisCard, TooltipBox, hourLabel } from './AnalysisCard';

const BATTERY_COLOR = '#845EC2';
const CHARGE_COLOR = '#10B981';
const DISCHARGE_COLOR = '#F43F5E';
const hourTick = (h: number) => String(h).padStart(2, '0');

export function SocBandCard({ analysis }: { analysis: DayAnalysis }) {
  const data = analysis.hours.map((h) => ({
    hour: h.hour,
    min: h.socMin,
    range: h.socMin !== null && h.socMax !== null ? h.socMax - h.socMin : null,
    max: h.socMax,
    avg: h.socAvg,
  }));

  return (
    <AnalysisCard title="Estado de carga (SoC) por hora" subtitle="Rango mínimo–máximo (banda) y promedio (línea)">
      <div style={{ width: '100%', height: 240 }}>
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="hour" interval={2} tickFormatter={hourTick} fontSize={12} />
            <YAxis domain={[0, 100]} width={44} fontSize={12} tickFormatter={(v) => `${v}%`} />
            <Tooltip
              content={({ active, payload }) => {
                const d = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined;
                if (!d) return null;
                const pct = (v: number | null) => (v === null ? '—' : `${v.toFixed(1)}%`);
                return (
                  <TooltipBox
                    title={hourLabel(d.hour)}
                    rows={[
                      ['Máximo', pct(d.max)],
                      ['Promedio', pct(d.avg)],
                      ['Mínimo', pct(d.min)],
                    ]}
                  />
                );
              }}
            />
            <Area
              dataKey="min"
              stackId="band"
              stroke="none"
              fill="transparent"
              isAnimationActive={false}
              connectNulls={false}
            />
            <Area
              dataKey="range"
              stackId="band"
              stroke="none"
              fill={BATTERY_COLOR}
              fillOpacity={0.2}
              isAnimationActive={false}
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="avg"
              stroke={BATTERY_COLOR}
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

export function ChargeBalanceCard({ analysis }: { analysis: DayAnalysis }) {
  const { chargeAh, dischargeAh } = analysis.battery;
  const data = analysis.hours.map((h) => ({
    hour: h.hour,
    charge: Number(h.chargeAh.toFixed(3)),
    discharge: -Number(h.dischargeAh.toFixed(3)),
  }));
  const net = chargeAh - dischargeAh;

  return (
    <AnalysisCard title="Balance de carga y descarga" subtitle="Carga (arriba) y descarga (abajo) de la batería por hora">
      <dl className="mb-3 grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-xs text-neutral-500">Cargado</dt>
          <dd className="font-semibold text-emerald-600">{chargeAh.toFixed(2)} Ah</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500">Descargado</dt>
          <dd className="font-semibold text-rose-600">{dischargeAh.toFixed(2)} Ah</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500">Balance neto</dt>
          <dd className="font-semibold text-neutral-900">
            {net >= 0 ? '+' : ''}
            {net.toFixed(2)} Ah
          </dd>
        </div>
      </dl>
      <div style={{ width: '100%', height: 200 }}>
        <ResponsiveContainer>
          <BarChart data={data} stackOffset="sign" margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="hour" interval={2} tickFormatter={hourTick} fontSize={12} />
            <YAxis width={52} fontSize={12} tickFormatter={(v) => `${v} Ah`} />
            <ReferenceLine y={0} stroke="#a3a3a3" />
            <Tooltip
              content={({ active, payload }) => {
                const d = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined;
                if (!d) return null;
                return (
                  <TooltipBox
                    title={hourLabel(d.hour)}
                    rows={[
                      ['Carga', `${d.charge.toFixed(3)} Ah`],
                      ['Descarga', `${(-d.discharge).toFixed(3)} Ah`],
                    ]}
                  />
                );
              }}
            />
            <Bar dataKey="charge" stackId="flow" fill={CHARGE_COLOR} isAnimationActive={false} />
            <Bar dataKey="discharge" stackId="flow" fill={DISCHARGE_COLOR} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </AnalysisCard>
  );
}
