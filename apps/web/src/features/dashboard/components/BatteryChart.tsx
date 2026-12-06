import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { format } from 'date-fns';
import { useHistoricalData } from '@/features/dashboard/hooks/useHistoricalData';
import type { Telemetry } from '@solar/firebase-types';

interface BatteryChartProps {
  deviceId: string;
  /** Start time in epoch milliseconds */
  startMs: number;
  /** End time in epoch milliseconds */
  endMs: number;
}

// Ancho fijo del gráfico > ancho típico de la columna (2/3 de pantalla) para forzar
// scroll horizontal dentro del contenedor, sin empujar el layout de la página.
const LINE_CHART_WIDTH = 1200;

export function BatteryChart({ deviceId, startMs, endMs }: BatteryChartProps) {
  const { data: fetchedData, isLoading, isError } = useHistoricalData({
    deviceId,
    startMs,
    endMs,
  });

  const [chartData, setChartData] = useState<Telemetry[]>([]);

  useEffect(() => {
    if (!fetchedData || fetchedData.length === 0) return;
    const sorted = [...fetchedData].sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
    setChartData((prev) => {
      const prevMap = new Map(prev.map((p) => [p.timestamp, p]));
      sorted.forEach((p) => prevMap.set(p.timestamp, p));
      return Array.from(prevMap.values()).sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
    });
  }, [fetchedData]);

  if (isLoading && chartData.length === 0) {
    return <div className="h-64 flex items-center justify-center text-neutral-400">Cargando...</div>;
  }

  if (isError && chartData.length === 0) {
    return <div className="h-64 flex items-center justify-center text-neutral-400">Sin datos históricos</div>;
  }

  const chartDataWithCurrent = chartData.map((t) => ({
    ...t,
    battery_current_mA: (t.battery_current ?? 0) * 1000,
  }));

  return (
    <div style={{ overflowX: 'auto', width: '100%' }}>
      <LineChart
        data={chartDataWithCurrent}
        width={LINE_CHART_WIDTH}
        height={300}
        margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
      >
        <Legend verticalAlign="bottom" height={36} />
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          type="number"
          dataKey="timestamp"
          domain={['dataMin', 'dataMax']}
          name="Tiempo"
          tickFormatter={(value) => format(new Date(Number(value) * 1000), 'HH:mm')}
        />
        <YAxis type="number" name="Voltaje (V)" tickFormatter={(value) => `${Number(value).toFixed(1)} V`} />
        <YAxis
          type="number"
          name="Corriente (mA)"
          orientation="right"
          yAxisId="right"
          tickFormatter={(value) => `${Number(value).toFixed(0)} mA`}
        />
        <Tooltip />
        <Line type="monotone" dataKey="battery_voltage" stroke="#845EC2" activeDot={{ r: 8 }} />
        <Line type="monotone" dataKey="battery_current_mA" stroke="#38BDF8" activeDot={{ r: 8 }} yAxisId="right" />
      </LineChart>
    </div>
  );
}