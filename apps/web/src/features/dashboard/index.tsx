import { PageHeader, StatCard } from '@/shared/components/layout';
import { useTelemetry } from '@/shared/lib';
import { Wifi, Battery, Cloud, Monitor, AlertCircle } from 'lucide-react';

export function DashboardPage() {
  const { telemetry, loading, error, isOnline } = useTelemetry();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="text-neutral-600">Cargando datos de telemetría...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="text-rose-600">Error al cargar telemetría: {error}</span>
      </div>
    );
  }

  if (!telemetry) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="text-neutral-600">Sin datos de telemetría disponibles</span>
      </div>
    );
  }

  const soc = Math.round(telemetry.battery_soc_est ?? 0);
  const solarPower = telemetry.solar_power ?? 0;
  const rssi = telemetry.rssi ?? -100;
  const lastUpdate = new Date(telemetry.timestamp * 1000).toLocaleTimeString();

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Monitoreo en tiempo real de tu instalación solar" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Generación Solar"
          value={solarPower.toFixed(1)}
          unit="kW"
          trend={`${rssi >= -70 ? '+12% vs ayer' : 'Señal débil'} ${lastUpdate}`}
          status={solarPower > 0 ? 'good' : 'neutral'}
        />
        <StatCard
          title="Batería"
          value={soc}
          unit="%"
          trend="Estable"
          status={soc >= 80 ? 'good' : soc >= 50 ? 'neutral' : 'warning'}
        />
        <StatCard
          title="Dispositivo"
          value={isOnline ? 'Online' : 'Offline'}
          trend={"Último: " + lastUpdate}
          status={isOnline ? 'good' : 'warning'}
        />
        <StatCard
          title="Señal Wi-Fi"
          value={isOnline ? rssi.toString() : '0'}
          unit="dBm"
          trend={isOnline ? (rssi >= -70 ? 'Buena' : 'Señal débil') : 'Desconectado'}
          status={isOnline ? (rssi >= -70 ? 'good' : rssi >= -85 ? 'neutral' : 'warning') : 'warning'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="metric-card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-neutral-900">Generación Solar - Tiempo Real</h3>
              <span className="text-xs font-semibold bg-emerald-100 text-emerald-700 px-2 py-1 rounded">En vivo</span>
            </div>
            <div className="h-64 flex items-center justify-center text-neutral-400">
              <Monitor className="w-12 h-12 opacity-50" />
              <p className="ml-2">Gráfica de generación en tiempo real</p>
            </div>
          </div>
        </div>

        <div>
          <div className="metric-card">
            <h3 className="font-semibold text-neutral-900 mb-4">Estado del Sistema</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Wifi className="w-4 h-4 text-blue-500" />
                  <span>Wi-Fi</span>
                </div>
                <span className={`text-xs font-semibold px-2 py-1 rounded ${isOnline ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                  {isOnline ? 'Conectado' : 'Desconectado'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Battery className="w-4 h-4 text-green-500" />
                  <span>Batería</span>
                </div>
                <span className="text-xs font-semibold text-neutral-600">{soc}%</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Cloud className="w-4 h-4 text-indigo-500" />
                  <span>Nube</span>
                </div>
                <span className="text-xs font-semibold bg-emerald-100 text-emerald-700 px-2 py-1 rounded">Sincronizado</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-4 h-4 text-neutral-400" />
                  <span>Alertas activas</span>
                </div>
                <span className="text-xs font-semibold bg-neutral-100 text-neutral-700 px-2 py-1 rounded">0</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
