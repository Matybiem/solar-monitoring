import type { DayAnalysis, TimedValue } from '../lib/dailyAnalytics';
import { formatClock } from '../lib/format';
import { AnalysisCard } from './AnalysisCard';

interface RecordRow {
  label: string;
  tv: TimedValue | null;
  unit: string;
  decimals: number;
}

export function RecordsCard({ analysis }: { analysis: DayAnalysis }) {
  const { solar, battery, wifi } = analysis;
  const rows: RecordRow[] = [
    { label: 'Potencia solar máxima', tv: solar.peak, unit: 'W', decimals: 1 },
    { label: 'SoC máximo', tv: battery.socMax, unit: '%', decimals: 1 },
    { label: 'SoC mínimo', tv: battery.socMin, unit: '%', decimals: 1 },
    { label: 'Voltaje batería máximo', tv: battery.voltageMax, unit: 'V', decimals: 2 },
    { label: 'Voltaje batería mínimo', tv: battery.voltageMin, unit: 'V', decimals: 2 },
    { label: 'Pico de carga', tv: battery.peakChargeA, unit: 'A', decimals: 2 },
    { label: 'Pico de descarga', tv: battery.peakDischargeA, unit: 'A', decimals: 2 },
    { label: 'Mejor señal Wi-Fi', tv: wifi.best, unit: 'dBm', decimals: 0 },
    { label: 'Peor señal Wi-Fi', tv: wifi.worst, unit: 'dBm', decimals: 0 },
  ];

  return (
    <AnalysisCard title="Registros del día" subtitle="Valores extremos y a qué hora ocurrieron">
      <table className="w-full text-sm">
        <thead className="sr-only">
          <tr>
            <th>Métrica</th>
            <th>Valor</th>
            <th>Hora</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {rows.map(({ label, tv, unit, decimals }) => (
            <tr key={label}>
              <td className="py-1.5 text-neutral-600">{label}</td>
              <td className="py-1.5 text-right font-semibold text-neutral-900">
                {tv ? `${tv.value.toFixed(decimals)} ${unit}` : '—'}
              </td>
              <td className="py-1.5 pl-3 text-right text-xs text-neutral-500">{tv ? formatClock(tv.at) : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </AnalysisCard>
  );
}
