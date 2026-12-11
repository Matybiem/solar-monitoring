import { useEffect, useMemo, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { useHistoricalData } from '@/features/dashboard/hooks/useHistoricalData';
import { downsampleMinMax } from '@/shared/lib';
import { ChartSkeleton, SkeletonRegion } from '@/shared/ui/skeleton';
import { useScrollerRef, type RegisterScroller } from '@/features/dashboard/hooks/useScrollSync';
import { buildChartTimeAxis, MAX_CHART_POINTS } from './chartTimeAxis';

interface BatteryChartProps {
  deviceId: string;
  /** Start time in epoch milliseconds */
  startMs: number;
  /** End time in epoch milliseconds */
  endMs: number;
  /** Si se muestran los puntos de datos en las líneas */
  showDots?: boolean;
  fillHeight?: boolean;
  /** Si se provee, el scroll horizontal se sincroniza con las demás gráficas registradas */
  registerScroller?: RegisterScroller;
}

const LINE_CHART_WIDTH = 20000;
const CHART_HEIGHT = 300;
const MARGIN_TOP = 20;
const X_AXIS_HEIGHT = 30;
const VOLTAGE_AXIS_WIDTH = 58;
const CURRENT_AXIS_WIDTH = 64;

export function BatteryChart({ deviceId, startMs, endMs, showDots = false, fillHeight = false, registerScroller }: BatteryChartProps) {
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

  // Downsample Min-Max antes de convertir corriente a mA para preservar picos/valles
  // de voltaje y corriente manteniendo Recharts fluido. La corriente se invierte de
  // signo (convención INA219 con el cableado actual) para mostrar + = carga, - = descarga.
  const chartDataWithCurrent = useMemo(() => {
    const sampled = downsampleMinMax(chartData, MAX_CHART_POINTS, [
      (t) => t.battery_voltage ?? 0,
      (t) => t.battery_current ?? 0,
    ]);
    return sampled.map((t) => ({
      ...t,
      battery_current_mA: -(t.battery_current ?? 0) * 1000,
    }));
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
      {/* Eje Y izquierdo fijo: Voltaje */}
      <div style={{ flexShrink: 0, height: fillHeight ? '100%' : CHART_HEIGHT, minHeight: CHART_HEIGHT }}>
        <ResponsiveContainer width={VOLTAGE_AXIS_WIDTH} height={fillHeight ? '100%' : CHART_HEIGHT}>
        <LineChart
          data={chartDataWithCurrent}
          margin={{ top: MARGIN_TOP, right: 0, left: 0, bottom: X_AXIS_HEIGHT }}
        >
          <YAxis
            yAxisId="left"
            dataKey="battery_voltage"
            width={VOLTAGE_AXIS_WIDTH}
            tickFormatter={(value) => `${Number(value).toFixed(1)} V`}
          />
          <Line
            yAxisId="left"
            dataKey="battery_voltage"
            stroke="transparent"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
        </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Área central desplazable (eje X) */}
      <div ref={setScrollEl} style={{ overflowX: 'auto', flex: 1, minWidth: 0, height: fillHeight ? '100%' : CHART_HEIGHT, minHeight: CHART_HEIGHT }}>
        <div style={{ width: LINE_CHART_WIDTH, height: fillHeight ? '100%' : CHART_HEIGHT, minHeight: CHART_HEIGHT }}>
        <ResponsiveContainer width="100%" height={fillHeight ? '100%' : CHART_HEIGHT}>
        <LineChart
          data={chartDataWithCurrent}
          margin={{ top: MARGIN_TOP, right: 0, left: 0, bottom: 0 }}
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
          <YAxis yAxisId="left" hide width={0} />
          <YAxis yAxisId="right" orientation="right" hide width={0} />
          <Tooltip />
          <Line
            type="monotone"
            yAxisId="left"
            dataKey="battery_voltage"
            stroke="#845EC2"
            dot={showDots}
            activeDot={showDots ? { r: 8 } : false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            yAxisId="right"
            dataKey="battery_current_mA"
            stroke="#38BDF8"
            dot={showDots}
            activeDot={showDots ? { r: 8 } : false}
            isAnimationActive={false}
          />
        </LineChart>
        </ResponsiveContainer>
        </div>
      </div>

      {/* Eje Y derecho fijo: Corriente */}
      <div style={{ flexShrink: 0, height: fillHeight ? '100%' : CHART_HEIGHT, minHeight: CHART_HEIGHT }}>
        <ResponsiveContainer width={CURRENT_AXIS_WIDTH} height={fillHeight ? '100%' : CHART_HEIGHT}>
        <LineChart
          data={chartDataWithCurrent}
          margin={{ top: MARGIN_TOP, right: 0, left: 0, bottom: X_AXIS_HEIGHT }}
        >
          <YAxis
            yAxisId="right"
            orientation="right"
            dataKey="battery_current_mA"
            width={CURRENT_AXIS_WIDTH}
            tickFormatter={(value) => `${Number(value).toFixed(0)} mA`}
          />
          <Line
            yAxisId="right"
            dataKey="battery_current_mA"
            stroke="transparent"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
        </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}