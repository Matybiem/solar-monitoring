import { PageHeader } from '@/shared/components/layout';
import { useTelemetry } from '@/shared/lib';
import { MetricCardSkeleton, SkeletonRegion } from '@/shared/ui/skeleton';
import { RefreshCw } from 'lucide-react';

export function DeviceStatusPage() {
  const { telemetry, loading, error, isOnline } = useTelemetry();

  if (loading) {
    return (
      <div>
        <PageHeader title="Estado del Dispositivo" subtitle="Información técnica del ESP32-C3 y conectividad" />
        <SkeletonRegion label="Cargando estado del dispositivo..." className="card-grid">
          <MetricCardSkeleton rows={3} />
          <MetricCardSkeleton rows={4} />
          <MetricCardSkeleton rows={4} />
        </SkeletonRegion>
      </div>
    );
  }

  if (error) {
    return (
      <div className="loading-screen">
        <span className="error-message">Error al cargar estado: {error}</span>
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

      <div className="card-grid">
        <div className="metric-card">
          <h3 className="card-title">Conectividad</h3>
          <div className="status-list">
            <div className="status-row">
              <span className="status-label">Estado Wi-Fi</span>
              <span className={`status-badge ${isOnline ? 'status-badge-success' : 'status-badge-danger'}`}>
                {isOnline ? 'Conectado' : 'Desconectado'}
              </span>
            </div>
            <div className="status-row">
              <span className="status-label">Señal (RSSI)</span>
              <span className="status-value">{isOnline ? rssi : 0} dBm</span>
            </div>
            <div className="status-row">
              <span className="status-label">Última sincronización</span>
              <span className="status-value">{lastUpdate}</span>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <h3 className="card-title">Firmware</h3>
          <div className="status-list">
            <div className="status-row">
              <span className="status-label">Versión</span>
              <span className="status-value">{telemetry?.fw_version ?? '--'}</span>
            </div>
            <div className="status-row">
              <span className="status-label">Uptime</span>
              <span className="status-value">{uptime}</span>
            </div>
            <div className="status-row">
              <span className="status-label">Memoria libre</span>
              <span className="status-value">{freeHeapKB} KB</span>
            </div>
            <button className="inline-action">
              <RefreshCw className="status-icon" /> Actualizar firmware
            </button>
          </div>
        </div>

        <div className="metric-card">
          <h3 className="card-title">Batería</h3>
          <div className="status-list">
            <div className="status-row">
              <span className="status-label">Voltaje</span>
              <span className="status-value">{(telemetry?.battery_voltage ?? 0).toFixed(2)} V</span>
            </div>
            <div className="status-row">
              <span className="status-label">Corriente</span>
              <span className="status-value">{(telemetry?.battery_current ?? 0).toFixed(2)} A</span>
            </div>
            <div className="status-row">
              <span className="status-label">SoC estimado</span>
              <span className="status-value">{soc}%</span>
            </div>
            <div className="progress-bar">
              <div className="progress-bar-fill" style={{ width: `${soc}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
