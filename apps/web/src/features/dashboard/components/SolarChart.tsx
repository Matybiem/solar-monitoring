import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format } from 'date-fns';
import { useHistoricalData } from '@/features/dashboard/hooks/useHistoricalData';

interface SolarChartProps {
  deviceId: string;
  /** Start time in epoch milliseconds */
  startMs: number;
  /** End time in epoch milliseconds */
  endMs: number;
}

export function SolarChart({ deviceId, startMs, endMs }: SolarChartProps) {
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

  // Ordenar por fecha ascendente para la gráfica
  const sorted = [...data].sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));

  // Detectar si el rango cruza más de un día para mostrar fecha en el eje X
  const firstMs = (sorted[0]?.timestamp ?? 0) * 1000;
  const lastMs = (sorted[sorted.length - 1]?.timestamp ?? 0) * 1000;
  const spansMultipleDays = new Date(firstMs).getDate() !== new Date(lastMs).getDate();
  const xTickFormat = spansMultipleDays ? 'dd/MM HH:mm' : 'HH:mm';

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={sorted} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
        <Legend verticalAlign="bottom" height={36} />
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="timestamp"
          name="Tiempo"
          tickFormatter={(value) => format(new Date(Number(value) * 1000), xTickFormat)}
        />
        <YAxis name="Potencia (kW)" domain={['auto', 'max']} />
        <Tooltip
          labelFormatter={(value) => format(new Date(Number(value) * 1000), 'dd/MM/yyyy HH:mm')}
        />
        <Line type="monotone" dataKey="solar_power" stroke="#845EC2" activeDot={{ r: 8 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}