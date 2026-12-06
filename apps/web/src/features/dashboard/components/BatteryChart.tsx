import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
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

const LINE_CHART_WIDTH = 1200;
const CHART_HEIGHT = 300;
const MARGIN_TOP = 20;
const X_AXIS_HEIGHT = 30;
const VOLTAGE_AXIS_WIDTH = 58;
const CURRENT_AXIS_WIDTH = 64;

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

  const xDomain = [Math.floor(startMs / 1000), Math.floor(endMs / 1000)];
  const chartDataWithCurrent = chartData.map((t) => ({
    ...t,
    battery_current_mA: (t.battery_current ?? 0) * 1000,
  }));

  return (
    <div style={{ display: 'flex', width: '100%' }}>
      {/* Eje Y izquierdo fijo: Voltaje */}
      <div style={{ flexShrink: 0 }}>
        <LineChart
          width={VOLTAGE_AXIS_WIDTH}
          height={CHART_HEIGHT}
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
      </div>

      {/* Área central desplazable (eje X) */}
      <div style={{ overflowX: 'auto', flex: 1, minWidth: 0 }}>
        <LineChart
          data={chartDataWithCurrent}
          width={LINE_CHART_WIDTH}
          height={CHART_HEIGHT}
          margin={{ top: MARGIN_TOP, right: 0, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            type="number"
            dataKey="timestamp"
            domain={xDomain}
            height={X_AXIS_HEIGHT}
            name="Tiempo"
            tickFormatter={(value) => format(new Date(Number(value) * 1000), 'HH:mm')}
          />
          <YAxis yAxisId="left" hide width={0} />
          <YAxis yAxisId="right" orientation="right" hide width={0} />
          <Tooltip />
          <Line type="monotone" yAxisId="left" dataKey="battery_voltage" stroke="#845EC2" activeDot={{ r: 8 }} />
          <Line type="monotone" yAxisId="right" dataKey="battery_current_mA" stroke="#38BDF8" activeDot={{ r: 8 }} />
        </LineChart>
      </div>

      {/* Eje Y derecho fijo: Corriente */}
      <div style={{ flexShrink: 0 }}>
        <LineChart
          width={CURRENT_AXIS_WIDTH}
          height={CHART_HEIGHT}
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
      </div>
    </div>
  );
}