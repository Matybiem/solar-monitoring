import { useEffect, useMemo, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { useHistoricalData } from '@/features/dashboard/hooks/useHistoricalData';
import { downsampleMinMax } from '@/shared/lib';
import { ChartSkeleton, SkeletonRegion } from '@/shared/ui/skeleton';
import { useScrollerRef, type RegisterScroller } from '@/features/dashboard/hooks/useScrollSync';
import { buildChartTimeAxis, MAX_CHART_POINTS } from './chartTimeAxis';

interface SolarChartProps {
  deviceId: string;
  /** Start time in epoch milliseconds */
  startMs: number;
  /** End time in epoch milliseconds */
  endMs: number;
  /** Si se muestran los puntos de datos en la línea */
  showDots?: boolean;
  fillHeight?: boolean;
  /** Si se provee, el scroll horizontal se sincroniza con las demás gráficas registradas */
  registerScroller?: RegisterScroller;
}

// Ancho fijo del gráfico > ancho típico de la columna (2/3 de pantalla) para forzar
// scroll horizontal dentro del contenedor, sin empujar el layout de la página.
const LINE_CHART_WIDTH = 20000;
const CHART_HEIGHT = 300;
const MARGIN_TOP = 20;
const X_AXIS_HEIGHT = 30;
const Y_AXIS_WIDTH = 60;

export function SolarChart({ deviceId, startMs, endMs, showDots = false, fillHeight = false, registerScroller }: SolarChartProps) {
  const { data: fetchedData, isLoading, isError } = useHistoricalData({
    deviceId,
    startMs,
    endMs,
  });

  const chartData = useMemo(() => fetchedData ?? [], [fetchedData]);
  const { scrollRef, setScrollEl } = useScrollerRef(registerScroller);
  const hasAutoScrolled = useRef(false);

  const { xDomain, xTicks, xTickFormat } = useMemo(
    () => buildChartTimeAxis(chartData, startMs, endMs),
    [chartData, startMs, endMs]
  );

  // Downsample Min-Max antes de transformar el signo para mantener fluidez en Recharts
  // conservando los picos de generación solar y corrigiendo la convención INA219.
  const chartDataWithSign = useMemo(() => {
    const sampled = downsampleMinMax(chartData, MAX_CHART_POINTS, [
      (t) => t.solar_power ?? 0,
    ]);
    return sampled.map((t) => ({ ...t, solar_power: -(t.solar_power ?? 0) }));
  }, [chartData]);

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
    return (
      <SkeletonRegion label="Cargando gráfico...">
        <ChartSkeleton />
      </SkeletonRegion>
    );
  }

  if (isError && chartData.length === 0) {
    return <div className="chart-placeholder">Sin datos históricos</div>;
  }

  return (
    <div style={{ display: 'flex', width: '100%', flex: '1 1 auto', minHeight: CHART_HEIGHT }}>
      {/* Eje Y fijo (no se desplaza) */}
      <div style={{ flexShrink: 0, height: fillHeight ? '100%' : CHART_HEIGHT, minHeight: CHART_HEIGHT }}>
        <ResponsiveContainer width={Y_AXIS_WIDTH} height={fillHeight ? '100%' : CHART_HEIGHT}>
        <LineChart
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
        </ResponsiveContainer>
      </div>

      {/* Área desplazable horizontalmente (eje X) */}
      <div ref={setScrollEl} style={{ overflowX: 'auto', flex: 1, minWidth: 0, height: fillHeight ? '100%' : CHART_HEIGHT, minHeight: CHART_HEIGHT }}>
        <div style={{ width: LINE_CHART_WIDTH, height: fillHeight ? '100%' : CHART_HEIGHT, minHeight: CHART_HEIGHT }}>
        <ResponsiveContainer width="100%" height={fillHeight ? '100%' : CHART_HEIGHT}>
        <LineChart
          data={chartDataWithSign}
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
          <Line
            type="monotone"
            dataKey="solar_power"
            stroke="#845EC2"
            dot={showDots}
            activeDot={showDots ? { r: 8 } : false}
            isAnimationActive={false}
          />
        </LineChart>
        </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}