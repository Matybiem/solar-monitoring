import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format } from 'date-fns';
import { useHistoricalData } from '@/features/dashboard/hooks/useHistoricalData';

interface BatteryChartProps {
  deviceId: string;
  /** Start time in epoch milliseconds */
  startMs: number;
  /** End time in epoch milliseconds */
  endMs: number;
}

export function BatteryChart({ deviceId, startMs, endMs }: BatteryChartProps) {
  const { data, isLoading, isError } = useHistoricalData({
    deviceId,
    startMs,
    endMs,
  });

  if (isLoading) {
    return <div className="h-64 flex items-center justify-center text-neutral-400">Cargando...</div>;
  }

  if (isError || !data || data.length === 0) {
    return <div className="h-64 flex items-center justify-center text-neutral-400">Sin datos históricos</div>;
  }

  const sorted = [...data].sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));

  // Map current from A to mA for the secondary axis
  const chartData = sorted.map((t) => ({
    ...t,
    battery_current_mA: (t.battery_current ?? 0) * 1000,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
        <Legend verticalAlign="bottom" height={36} />
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="timestamp"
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
    </ResponsiveContainer>
  );
}