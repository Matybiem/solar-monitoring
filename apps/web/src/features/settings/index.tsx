import { PageHeader } from '@/shared/components/layout';
import { SkySimulatorCard } from '@/features/sky';
import { SettingsIcon, User, Shield, Bell } from 'lucide-react';

export function SettingsPage() {
  return (
    <div>
      <PageHeader title="Configuración" subtitle="Ajustes del sistema y preferencias" />
      
      <div className="card-grid">
        <nav className="settings-nav-col">
          <div className="metric-card">
            <div className="settings-nav-list">
              <button className="settings-nav-item">
                <SettingsIcon className="settings-nav-icon" /> General
              </button>
              <button className="settings-nav-item">
                <User className="settings-nav-icon" /> Perfil
              </button>
              <button className="settings-nav-item">
                <Shield className="settings-nav-icon" /> Seguridad
              </button>
              <button className="settings-nav-item">
                <Bell className="settings-nav-icon" /> Notificaciones
              </button>
            </div>
          </div>
        </nav>

        <div className="settings-content-col space-y-4">
          <div className="metric-card">
            <h3 className="section-title">Configuración General</h3>
            <div className="form-stack">
              <div>
                <label className="form-label">Unidad de temperatura</label>
                <select className="select-field">
                  <option>Celsius (°C)</option>
                  <option>Fahrenheit (°F)</option>
                </select>
              </div>
              <div>
                <label className="form-label">Intervalo de actualización</label>
                <select className="select-field">
                  <option>30 segundos</option>
                  <option>1 minuto</option>
                  <option>5 minutos</option>
                </select>
              </div>
              <div>
                <label className="form-label">Tema</label>
                <select className="select-field">
                  <option>Sistema</option>
                  <option>Claro</option>
                  <option>Oscuro</option>
                </select>
              </div>
            </div>
          </div>
          {import.meta.env.DEV && <SkySimulatorCard />}
        </div>
      </div>
    </div>
  );
}
