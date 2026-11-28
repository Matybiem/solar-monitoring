import { PageHeader } from '@/shared/components/layout';
import { useTelemetry } from '@/shared/lib';
import { RefreshCw } from 'lucide-react';

export function DeviceStatusPage() {
  const { telemetry, loading, error, isOnline } = useTelemetry();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="text-neutral-600">Cargando estado del dispositivo...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="text-rose-600">Error al cargar estado: {error}</span>
      </div>
    );
  }

  const soc = Math.round(telemetry?.battery_soc_est ?? 0);
  const rssi = telemetry?.rssi ?? -100;
  const lastUpdate = telemetry
    ? new Date(telemetry.timestamp * 1000).toLocaleTimeString()
    : '--';
  const uptime = telemetry?.uptime_sec
    ? `${Math.floor(telemetry.uptime_sec / 3600)}h ${Math.floor((telemetry.uptime_sec % 3600) / 60)}m`
    : '--';
  const freeHeapKB = telemetry?.free_heap_bytes
    ? Math.round(telemetry.free_heap_bytes / 1024)
    : 0;

  return (
    <div>
      <PageHeader title="Estado del Dispositivo" subtitle="Información técnica del ESP32-C3 y conectividad" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="metric-card">
          <h3 className="font-semibold text-neutral-900 mb-4">Conectividad</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-neutral-600">Estado Wi-Fi</span>
              <span
                className={`text-xs font-semibold px-2 py-1 rounded ${
                  isOnline
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                {isOnline ? 'Conectado' : 'Desconectado'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-600">Señal (RSSI)</span>
              <span className="text-neutral-900 font-mono">{isOnline ? rssi : 0} dBm</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-600">Última sincronización</span>
              <span className="text-neutral-900 font-mono">{lastUpdate}</span>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <h3 className="font-semibold text-neutral-900 mb-4">Firmware</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-neutral-600">Versión</span>
              <span className="text-neutral-900 font-mono">{telemetry?.fw_version ?? '--'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-600">Uptime</span>
              <span className="text-neutral-900 font-mono">{uptime}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-600">Memoria libre</span>
              <span className="text-neutral-900 font-mono">{freeHeapKB} KB</span>
            </div>
            <button className="w-full btn-ghost mt-4">
              <RefreshCw className="w-4 h-4 mr-2" /> Actualizar firmware
            </button>
          </div>
        </div>

        <div className="metric-card">
          <h3 className="font-semibold text-neutral-900 mb-4">Batería</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-neutral-600">Voltaje</span>
              <span className="text-neutral-900 font-mono">{(telemetry?.battery_voltage ?? 0).toFixed(2)} V</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-600">Corriente</span>
              <span className="text-neutral-900 font-mono">{(telemetry?.battery_current ?? 0).toFixed(2)} A</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-600">SoC estimado</span>
              <span className="text-neutral-900 font-mono">{soc}%</span>
            </div>
            <div className="w-full bg-neutral-200 rounded-full h-2 mb-4">
              <div className="bg-emerald-600 h-2 rounded-full" style={{ width: `${soc}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
