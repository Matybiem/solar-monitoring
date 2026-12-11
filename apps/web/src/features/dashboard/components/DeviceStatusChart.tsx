import { useEffect, useMemo, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { useHistoricalData } from '@/features/dashboard/hooks/useHistoricalData';
import { useScrollerRef, type RegisterScroller } from '@/features/dashboard/hooks/useScrollSync';
import { ChartSkeleton, SkeletonRegion } from '@/shared/ui/skeleton';
import { buildChartTimeAxis } from './chartTimeAxis';
import { buildDeviceStatusSeries } from './deviceStatusSeries';

interface DeviceStatusChartProps {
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

const LINE_CHART_WIDTH = 20000;
const CHART_HEIGHT = 300;
const MARGIN_TOP = 20;
const X_AXIS_HEIGHT = 30;
const Y_AXIS_WIDTH = 70;
const STATUS_ONLINE_LEVEL = 0.75;
const STATUS_OFFLINE_LEVEL = 0.25;
const STATUS_TICKS = [STATUS_OFFLINE_LEVEL, STATUS_ONLINE_LEVEL];

const statusLabel = (value: unknown) => (Number(value) >= 0.5 ? 'Online' : 'Offline');

export function DeviceStatusChart({
  deviceId,
  startMs,
  endMs,
  showDots = false,
  fillHeight = false,
  registerScroller,
}: DeviceStatusChartProps) {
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

  // Solo transiciones online/offline: no requiere downsampling. Los niveles se ubican en
  // 3/4 (online) y 1/4 (offline) del eje Y [0, 1] para que no queden pegados a los bordes.
  const statusData = useMemo(
    () =>
      buildDeviceStatusSeries(
        chartData.map((t) => t.timestamp),
        Math.floor(endMs / 1000)
      ).map((p) => ({
        timestamp: p.timestamp,
        online: p.online === 1 ? STATUS_ONLINE_LEVEL : STATUS_OFFLINE_LEVEL,
      })),
    [chartData, endMs]
  );

  // Desplazar al final (último dato) solo en la carga/recarga inicial, una vez.
  useEffect(() => {
    if (hasAutoScrolled.current) return;
    if (chartData.length === 0) return;
    const el = scrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
      hasAutoScrolled.current = true;
    }
  }, [chartData, scrollRef]);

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
          data={statusData}
          margin={{ top: MARGIN_TOP, right: 0, left: 0, bottom: X_AXIS_HEIGHT }}
        >
          <YAxis
            dataKey="online"
            domain={[0, 1]}
            ticks={STATUS_TICKS}
            width={Y_AXIS_WIDTH}
            tickFormatter={statusLabel}
          />
          <Line
            type="stepAfter"
            dataKey="online"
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
          data={statusData}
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
          <YAxis hide domain={[0, 1]} width={0} />
          <Tooltip
            labelFormatter={(value) => format(new Date(Number(value) * 1000), 'dd/MM/yyyy HH:mm:ss')}
            formatter={(value) => [statusLabel(value), 'Estado']}
          />
          <Line
            type="stepAfter"
            dataKey="online"
            stroke="#10B981"
            strokeWidth={2}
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
