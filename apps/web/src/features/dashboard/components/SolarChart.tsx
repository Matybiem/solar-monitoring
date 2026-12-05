import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { format } from 'date-fns';
import { useHistoricalData } from '@/features/dashboard/hooks/useHistoricalData';
import type { Telemetry } from '@solar/firebase-types';

interface SolarChartProps {
  deviceId: string;
  /** Start time in epoch milliseconds */
  startMs: number;
  /** End time in epoch milliseconds */
  endMs: number;
}

const MIN_CHART_WIDTH = 800;
const PX_PER_POINT = 3;
const MAX_CHART_WIDTH = 12000;

export function SolarChart({ deviceId, startMs, endMs }: SolarChartProps) {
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

  const firstMs = (chartData[0]?.timestamp ?? 0) * 1000;
  const lastMs = (chartData[chartData.length - 1]?.timestamp ?? 0) * 1000;
  const spansMultipleDays = firstMs > 0 && new Date(firstMs).getDate() !== new Date(lastMs).getDate();
  const xTickFormat = spansMultipleDays ? 'dd/MM HH:mm' : 'HH:mm';

  // Ancho proporcional a la cantidad de datos para que siempre haya scroll horizontal
  // cuando la serie supera el ancho visible de la tarjeta.
  const chartWidth = Math.min(
    Math.max(chartData.length * PX_PER_POINT, MIN_CHART_WIDTH),
    MAX_CHART_WIDTH,
  );

  return (
    <div style={{ overflowX: 'auto', width: '100%' }}>
      <LineChart
        data={chartData}
        width={chartWidth}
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
          tickFormatter={(value) => format(new Date(Number(value) * 1000), xTickFormat)}
        />
        <YAxis name="Potencia (kW)" domain={['auto', 'max']} />
        <Tooltip
          labelFormatter={(value) => format(new Date(Number(value) * 1000), 'dd/MM/yyyy HH:mm')}
        />
        <Line type="monotone" dataKey="solar_power" stroke="#845EC2" activeDot={{ r: 8 }} />
      </LineChart>
    </div>
  );
}