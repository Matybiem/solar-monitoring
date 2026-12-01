import { PageHeader, EmptyState } from '@/shared/components/layout';
import { Cloud, Thermometer, Wind } from 'lucide-react';

export function WeatherPage() {
  return (
    <div>
      <PageHeader title="Información Meteorológica" subtitle="Datos climáticos para análisis de generación solar" />
      
      <div className="weather-grid">
        <div className="metric-card">
          <h3 className="weather-title">Temperatura</h3>
          <div className="weather-value">--°C</div>
          <Cloud className="weather-icon" />
        </div>
        <div className="metric-card">
          <h3 className="weather-title">Humedad</h3>
          <div className="weather-value">--%</div>
          <Thermometer className="weather-icon" />
        </div>
        <div className="metric-card">
          <h3 className="weather-title">Nubosidad</h3>
          <div className="weather-value">--%</div>
          <Wind className="weather-icon" />
        </div>
        <div className="metric-card">
          <h3 className="weather-title">Índice UV</h3>
          <div className="weather-value">--</div>
        </div>
      </div>

      <EmptyState
        title="Datos meteorológicos no disponibles"
        description="La integración con el servicio meteorológico estará disponible próximamente."
      />
    </div>
  );
}
