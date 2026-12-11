import { StatCard } from '@/shared/components/layout';
import { useTelemetry } from '@/shared/lib';
import { SolarChart } from '@/features/dashboard/components/SolarChart';
import { BatteryChart } from '@/features/dashboard/components/BatteryChart';
import { WifiChart } from '@/features/dashboard/components/WifiChart';
import { DeviceStatusChart } from '@/features/dashboard/components/DeviceStatusChart';
import { useTrenTarjetas } from '@/features/dashboard/hooks/useTrenTarjetas';
import { useScrollSync } from '@/features/dashboard/hooks/useScrollSync';
import { ChartSkeleton, Skeleton, SkeletonRegion, StatCardSkeleton } from '@/shared/ui/skeleton';
import { useEffect, useState } from 'react';
import { format } from 'date-fns';
// import { Wifi, Battery, Cloud, AlertCircle } from 'lucide-react'; // junto con la metric-card comentada abajo

export function DashboardPage() {
  const { telemetry, loading, error, isOnline } = useTelemetry();
  const { apilado, volando, alternar, filaRef, stackRef } = useTrenTarjetas();

  // Rango de historial para las gráficas: ventana móvil de las últimas 24 horas
  const [endMs, setEndMs] = useState(Date.now());

  // Actualizar endMs cada 30s para que la ventana de consulta llegue hasta "ahora"
  useEffect(() => {
    const interval = setInterval(() => setEndMs(Date.now()), 30 * 1000);
    return () => clearInterval(interval);
  }, []);

  // ventana móvil: startMs se desplaza junto con endMs para mantener 24 h exactas
  const startMs = endMs - 24 * 60 * 60 * 1000;

  const [selectedMetric, setSelectedMetric] = useState<'solar' | 'battery' | 'wifi' | 'device'>('solar');
  const [viewMode, setViewMode] = useState<'all' | 'single'>('single');
  const [showPoints, setShowPoints] = useState(false);
  const registerScroller = useScrollSync();

  // El cambio de vista (1 gráfico <-> todos) se aplica al terminar el vuelo de las tarjetas
  // para que el montaje de los gráficos (pesado) no compita con la animación.
  const [modoVisible, setModoVisible] = useState(viewMode);
  useEffect(() => {
    if (!volando) setModoVisible(viewMode);
  }, [viewMode, volando]);

  if (loading) {
    return (
      <SkeletonRegion label="Cargando datos de telemetría...">
        <div className="stat-grid">
          {Array.from({ length: 4 }, (_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        <div className="metric-card mt-1">
          <div className="stat-card-header">
            <Skeleton className="h-5 w-56" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <ChartSkeleton />
        </div>
      </SkeletonRegion>
    );
  }

  if (error) {
    return (
      <div className="loading-screen">
        <span className="error-message">Error al cargar telemetría: {error}</span>
      </div>
    );
  }

  if (!telemetry) {
    return (
      <div className="loading-screen">
        <span className="loading-message">Sin datos de telemetría disponibles</span>
      </div>
    );
  }

  const soc = Math.round(telemetry.battery_soc_est ?? 0);
  const solarPower = telemetry.solar_power ?? 0;
  const rssi = telemetry.rssi ?? -100;
  const lastUpdate = new Date(telemetry.timestamp * 1000).toLocaleTimeString();

  const tarjetas = (
    <>
      <StatCard
        title="Generación Solar"
        value={(-solarPower).toFixed(1)}
        unit="kW"
        trend={`${rssi >= -70 ? '+12% vs ayer' : 'Señal débil'} ${lastUpdate}`}
        status={solarPower < 0 ? 'good' : 'neutral'}
        onClick={() => setSelectedMetric('solar')}
        selected={selectedMetric === 'solar'}
        tarjetaTren
      />
      <StatCard
        title="Batería"
        value={soc}
        unit="%"
        trend="Estable"
        status={soc >= 80 ? 'good' : soc >= 50 ? 'neutral' : 'warning'}
        onClick={() => setSelectedMetric('battery')}
        selected={selectedMetric === 'battery'}
        tarjetaTren
      />
      <StatCard
        title="Señal Wi-Fi"
        value={isOnline ? rssi.toString() : '0'}
        unit="dBm"
        trend={isOnline ? (rssi >= -70 ? 'Buena' : 'Señal débil') : 'Desconectado'}
        status={isOnline ? (rssi >= -70 ? 'good' : rssi >= -85 ? 'neutral' : 'warning') : 'warning'}
        onClick={() => setSelectedMetric('wifi')}
        selected={selectedMetric === 'wifi'}
        tarjetaTren
      />
      <StatCard
        title="Dispositivo"
        value={isOnline ? 'Online' : 'Offline'}
        trend={"Último: " + lastUpdate}
        status={isOnline ? 'good' : 'warning'}
        onClick={() => setSelectedMetric('device')}
        selected={selectedMetric === 'device'}
        tarjetaTren
      />
    </>
  );

  return (
    <div className="relative flex flex-[1_0_auto] flex-col">
      <button
        type="button"
        className="view-toggle"
        onClick={() => {
          if (alternar()) setViewMode((prev) => (prev === 'all' ? 'single' : 'all'));
        }}
        aria-pressed={viewMode === 'single'}
        title={viewMode === 'all' ? 'Ver un gráfico' : 'Ver todos los gráficos'}
      >
        {viewMode === 'all' ? 'Ver Uno' : 'Ver Todos'}
      </button>

      {/* content-panel: 2 filas */}
      <div className={`grid ${apilado ? 'grid-rows-[minmax(0,1fr)]' : 'grid-rows-[auto_minmax(0,1fr)]'} gap-y-1 flex-1 min-h-0`}>
        {/* Fila 1: stat-cards (4 tarjetas resumen) — se oculta cuando están apiladas */}
        {!apilado && (
          <div ref={filaRef} className="stat-grid">
            {tarjetas}
          </div>
        )}

        {/* Fila 2: 2 columnas (2fr + 1fr) cuando la columna 2 tiene contenido (tarjetas
            apiladas); vacía, se contrae y los gráficos ocupan todo el ancho. En la vuelta
            (Ver Uno) se mantiene la columna lateral mientras las tarjetas vuelan, y el
            gráfico se expande recién cuando termina la animación. */}
        <div className={`grid ${apilado || volando ? 'grid-cols-[minmax(0,2.5fr)_minmax(0,0.5fr)]' : 'grid-cols-[minmax(0,1fr)]'} gap-6 h-full min-h-0`}>
          {/* Columna 1 (2fr): Gráficas */}
          <div className={`grid ${modoVisible === 'all' ? 'grid-rows-auto' : 'grid-rows-[minmax(0,1fr)]'} gap-4 min-w-0 min-h-0`}>
            {modoVisible === 'all' ? (
              <>
                <div className="metric-card">
                  <div className="stat-card-header">
                    <span className="card-title-inline">Generación Solar - Tiempo Real</span>
                    <span className="badge badge-success">En vivo</span>
                    <button
                      type="button"
                      className="chart-toggle"
                      onClick={() => setShowPoints((prev) => !prev)}
                    >
                      {showPoints ? 'Puntos: ON' : 'Puntos: OFF'}
                    </button>
                    <span className="card-window-label">({format(new Date(startMs), 'dd/MM')} - {format(new Date(endMs), 'dd/MM')})</span>
                  </div>
                  <SolarChart deviceId={telemetry.deviceId} startMs={startMs} endMs={endMs} showDots={showPoints} registerScroller={registerScroller} />
                </div>
                <div className="metric-card">
                  <div className="stat-card-header">
                    <span className="card-title-inline">Batería - Registro Histórico</span>
                    <span className="badge badge-success">En vivo</span>
                    <button
                      type="button"
                      className="chart-toggle"
                      onClick={() => setShowPoints((prev) => !prev)}
                    >
                      {showPoints ? 'Puntos: ON' : 'Puntos: OFF'}
                    </button>
                    <span className="card-window-label">({format(new Date(startMs), 'dd/MM')} - {format(new Date(endMs), 'dd/MM')})</span>
                  </div>
                  <BatteryChart deviceId={telemetry.deviceId} startMs={startMs} endMs={endMs} showDots={showPoints} registerScroller={registerScroller} />
                </div>
                <div className="metric-card">
                  <div className="stat-card-header">
                    <span className="card-title-inline">Señal Wi-Fi - Registro Histórico</span>
                    <span className="badge badge-success">En vivo</span>
                    <button
                      type="button"
                      className="chart-toggle"
                      onClick={() => setShowPoints((prev) => !prev)}
                    >
                      {showPoints ? 'Puntos: ON' : 'Puntos: OFF'}
                    </button>
                    <span className="card-window-label">({format(new Date(startMs), 'dd/MM')} - {format(new Date(endMs), 'dd/MM')})</span>
                  </div>
                  <WifiChart deviceId={telemetry.deviceId} startMs={startMs} endMs={endMs} showDots={showPoints} registerScroller={registerScroller} />
                </div>
                <div className="metric-card">
                  <div className="stat-card-header">
                    <span className="card-title-inline">Dispositivo - Estado Online/Offline</span>
                    <span className="badge badge-success">En vivo</span>
                    <button
                      type="button"
                      className="chart-toggle"
                      onClick={() => setShowPoints((prev) => !prev)}
                    >
                      {showPoints ? 'Puntos: ON' : 'Puntos: OFF'}
                    </button>
                    <span className="card-window-label">({format(new Date(startMs), 'dd/MM')} - {format(new Date(endMs), 'dd/MM')})</span>
                  </div>
                  <DeviceStatusChart deviceId={telemetry.deviceId} startMs={startMs} endMs={endMs} showDots={showPoints} registerScroller={registerScroller} />
                </div>
              </>
            ) : (
              <div className="metric-card flex min-h-0 flex-col">
                <div className="stat-card-header">
                  <span className="card-title-inline">
                    {selectedMetric === 'solar'
                      ? 'Generación Solar - Tiempo Real'
                      : selectedMetric === 'battery'
                        ? 'Batería - Registro Histórico'
                        : selectedMetric === 'wifi'
                          ? 'Señal Wi-Fi - Registro Histórico'
                          : 'Dispositivo - Estado Online/Offline'}
                  </span>
                  <span className="badge badge-success">En vivo</span>
                  <button
                    type="button"
                    className="chart-toggle"
                    onClick={() => setShowPoints((prev) => !prev)}
                  >
                    {showPoints ? 'Puntos: ON' : 'Puntos: OFF'}
                  </button>
                  <span className="card-window-label">({format(new Date(startMs), 'dd/MM')} - {format(new Date(endMs), 'dd/MM')})</span>
                </div>
                {selectedMetric === 'solar' ? (
                  <SolarChart deviceId={telemetry.deviceId} startMs={startMs} endMs={endMs} showDots={showPoints} fillHeight />
                ) : selectedMetric === 'battery' ? (
                  <BatteryChart deviceId={telemetry.deviceId} startMs={startMs} endMs={endMs} showDots={showPoints} fillHeight />
                ) : selectedMetric === 'wifi' ? (
                  <WifiChart deviceId={telemetry.deviceId} startMs={startMs} endMs={endMs} showDots={showPoints} fillHeight />
                ) : (
                  <DeviceStatusChart deviceId={telemetry.deviceId} startMs={startMs} endMs={endMs} showDots={showPoints} fillHeight />
                )}
              </div>
            )}
          </div>

          {/* Columna 2 (1fr): visible solo con contenido (tarjetas apiladas); si se
              descomenta la metric-card "Estado del Sistema", mostrarla sin apilar también */}
          {apilado && (
            <div className="grid grid-rows-auto gap-4 min-w-0 sticky top-16 self-start">
            {/*<div className="metric-card">
              <h3 className="card-title">Estado del Sistema</h3>
              <div className="status-list">
                <div className="status-row">
                  <div className="status-row-inner">
                    <Wifi className="status-icon status-icon-blue" />
                    <span>Wi-Fi</span>
                  </div>
                  <span className={`status-badge ${isOnline ? 'status-badge-success' : 'status-badge-danger'}`}>
                    {isOnline ? 'Conectado' : 'Desconectado'}
                  </span>
                </div>
                <div className="status-row">
                  <div className="status-row-inner">
                    <Battery className="status-icon status-icon-green" />
                    <span>Batería</span>
                  </div>
                  <span className="status-value">{soc}%</span>
                </div>
                <div className="status-row">
                  <div className="status-row-inner">
                    <Cloud className="status-icon status-icon-indigo" />
                    <span>Nube</span>
                  </div>
                  <span className="status-badge status-badge-success">Sincronizado</span>
                </div>
                <div className="status-row">
                  <div className="status-row-inner">
                    <AlertCircle className="status-icon status-icon-neutral" />
                    <span>Alertas activas</span>
                  </div>
                  <span className="status-badge status-badge-neutral">0</span>
                </div>
              </div>
            </div>*/}

              <div ref={stackRef} className="flex flex-col gap-4">
                {tarjetas}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
