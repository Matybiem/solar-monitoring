import { useEffect, useRef, useState } from 'react';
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
  /** Si se muestran los puntos de datos en la línea */
  showDots?: boolean;
}

// Ancho fijo del gráfico > ancho típico de la columna (2/3 de pantalla) para forzar
// scroll horizontal dentro del contenedor, sin empujar el layout de la página.
const LINE_CHART_WIDTH = 20000;
const CHART_HEIGHT = 300;
const MARGIN_TOP = 20;
const X_AXIS_HEIGHT = 30;
const Y_AXIS_WIDTH = 60;

export function SolarChart({ deviceId, startMs, endMs, showDots = false }: SolarChartProps) {
  const { data: fetchedData, isLoading, isError } = useHistoricalData({
    deviceId,
    startMs,
    endMs,
  });

  const [chartData, setChartData] = useState<Telemetry[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasAutoScrolled = useRef(false);

  useEffect(() => {
    if (!fetchedData || fetchedData.length === 0) return;
    const sorted = [...fetchedData].sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
    setChartData((prev) => {
      const prevMap = new Map(prev.map((p) => [p.timestamp, p]));
      sorted.forEach((p) => prevMap.set(p.timestamp, p));
      return Array.from(prevMap.values()).sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
    });
  }, [fetchedData]);

  // Desplazar al final (último dato) solo en la carga/recarga inicial, una vez.
  useEffect(() => {
    if (hasAutoScrolled.current) return;
    if (chartData.length === 0) return;
    const el = scrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
      hasAutoScrolled.current = true;
    }
  }, [chartData]);

  if (isLoading && chartData.length === 0) {
    return <div className="chart-placeholder">Cargando...</div>;
  }

  if (isError && chartData.length === 0) {
    return <div className="chart-placeholder">Sin datos históricos</div>;
  }

  const firstMs = (chartData[0]?.timestamp ?? 0) * 1000;
  const lastMs = (chartData[chartData.length - 1]?.timestamp ?? 0) * 1000;
  const spansMultipleDays = firstMs > 0 && new Date(firstMs).getDate() !== new Date(lastMs).getDate();
  const xTickFormat = spansMultipleDays ? 'dd/MM HH:mm' : 'HH:mm';

  // Ticks del eje X cada 5 minutos, alineados a la hora (00:00, 00:05, 00:10...)
  const tickIntervalSec = 5 * 60;
  const startSec = Math.floor(startMs / 1000);
  const endSec = Math.floor(endMs / 1000);
  const hourStartSec = Math.floor(startSec / 3600) * 3600;
  const xTicks: number[] = [];
  for (let v = hourStartSec; v <= endSec; v += tickIntervalSec) {
    if (v >= startSec) xTicks.push(v);
  }
  const xDomain = [startSec, endSec];

  // Corregir el signo: solar_power llega negativo por convención INA219;
  // la generación solar se muestra positiva.
  const chartDataWithSign = chartData.map((t) => ({ ...t, solar_power: -(t.solar_power ?? 0) }));

  return (
    <div style={{ display: 'flex', width: '100%' }}>
      {/* Eje Y fijo (no se desplaza) */}
      <div style={{ flexShrink: 0 }}>
        <LineChart
          width={Y_AXIS_WIDTH}
          height={CHART_HEIGHT}
          data={chartDataWithSign}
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
      <div ref={scrollRef} style={{ overflowX: 'auto', flex: 1, minWidth: 0 }}>
        <LineChart
          data={chartDataWithSign}
          width={LINE_CHART_WIDTH}
          height={CHART_HEIGHT}
          margin={{ top: MARGIN_TOP, right: 30, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            type="number"
            dataKey="timestamp"
            domain={xDomain}
            ticks={xTicks}
            height={X_AXIS_HEIGHT}
            name="Tiempo"
            tickFormatter={(value) => format(new Date(Number(value) * 1000), xTickFormat)}
          />
          <YAxis hide domain={['auto', 'max']} width={0} />
          <Tooltip
            labelFormatter={(value) => format(new Date(Number(value) * 1000), 'dd/MM/yyyy HH:mm')}
          />
          <Line type="monotone" dataKey="solar_power" stroke="#845EC2" dot={showDots} activeDot={showDots ? { r: 8 } : false} />
        </LineChart>
      </div>
    </div>
  );
}