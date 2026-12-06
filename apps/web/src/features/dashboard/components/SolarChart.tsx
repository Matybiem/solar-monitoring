import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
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

// Ancho fijo del gráfico > ancho típico de la columna (2/3 de pantalla) para forzar
// scroll horizontal dentro del contenedor, sin empujar el layout de la página.
const LINE_CHART_WIDTH = 1200;
const CHART_HEIGHT = 300;
const MARGIN_TOP = 20;
const X_AXIS_HEIGHT = 30;
const Y_AXIS_WIDTH = 60;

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
  const xDomain = [Math.floor(startMs / 1000), Math.floor(endMs / 1000)];

  return (
    <div style={{ display: 'flex', width: '100%' }}>
      {/* Eje Y fijo (no se desplaza) */}
      <div style={{ flexShrink: 0 }}>
        <LineChart
          width={Y_AXIS_WIDTH}
          height={CHART_HEIGHT}
          data={chartData}
          margin={{ top: MARGIN_TOP, right: 0, left: 0, bottom: X_AXIS_HEIGHT }}
        >
          <YAxis dataKey="solar_power" domain={['auto', 'max']} width={Y_AXIS_WIDTH} />
          <Line
            type="monotone"
            dataKey="solar_power"
            stroke="transparent"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </div>

      {/* Área desplazable horizontalmente (eje X) */}
      <div style={{ overflowX: 'auto', flex: 1, minWidth: 0 }}>
        <LineChart
          data={chartData}
          width={LINE_CHART_WIDTH}
          height={CHART_HEIGHT}
          margin={{ top: MARGIN_TOP, right: 30, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            type="number"
            dataKey="timestamp"
            domain={xDomain}
            height={X_AXIS_HEIGHT}
            name="Tiempo"
            tickFormatter={(value) => format(new Date(Number(value) * 1000), xTickFormat)}
          />
          <YAxis hide domain={['auto', 'max']} width={0} />
          <Tooltip
            labelFormatter={(value) => format(new Date(Number(value) * 1000), 'dd/MM/yyyy HH:mm')}
          />
          <Line type="monotone" dataKey="solar_power" stroke="#845EC2" activeDot={{ r: 8 }} />
        </LineChart>
      </div>
    </div>
  );
}