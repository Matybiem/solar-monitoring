import { useSky } from '../hooks/useSky';

const WEATHER_OPTIONS: Array<{ code: number | null; label: string }> = [
  { code: null, label: 'Según el pronóstico' },
  { code: 0, label: 'Despejado' },
  { code: 2, label: 'Parcialmente nublado' },
  { code: 3, label: 'Nublado' },
  { code: 45, label: 'Niebla' },
  { code: 51, label: 'Llovizna' },
  { code: 61, label: 'Lluvia' },
  { code: 71, label: 'Nieve' },
  { code: 80, label: 'Chubascos' },
  { code: 95, label: 'Tormenta' },
];

const TIME_STEP_MIN = 5;

const formatMinute = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

/** Herramienta de desarrollo: fuerza la hora y el clima para ver todos los estados del cielo y la burbuja. */
export function SkySimulatorCard() {
  const { override, setOverride, minuteOfDay } = useSky();
  const simulating = override !== null;
  const simulatedMinute = override?.minuteOfDay ?? minuteOfDay;

  return (
    <div className="metric-card">
      <h3 className="section-title">Simulación de cielo (solo desarrollo)</h3>
      <p className="mb-4 text-sm text-neutral-600">
        Fija la hora y el clima para revisar el fondo animado y la burbuja sin esperar a que cambie el día.
      </p>

      <div className="form-stack">
        <label className="flex items-center gap-2 text-sm font-medium text-neutral-700">
          <input
            type="checkbox"
            className="h-4 w-4 accent-primary-600"
            checked={simulating}
            onChange={(e) =>
              setOverride(e.target.checked ? { minuteOfDay: minuteOfDay, weatherCode: null } : null)
            }
          />
          Simular hora y clima
        </label>

        <div>
          <label className="form-label" htmlFor="sky-sim-time">
            Hora simulada: <span className="font-semibold">{formatMinute(simulatedMinute)}</span>
          </label>
          <input
            id="sky-sim-time"
            type="range"
            className="w-full accent-primary-600 disabled:opacity-40"
            min={0}
            max={1439}
            step={TIME_STEP_MIN}
            value={simulatedMinute}
            disabled={!simulating}
            onChange={(e) =>
              setOverride({ weatherCode: override?.weatherCode ?? null, minuteOfDay: Number(e.target.value) })
            }
          />
        </div>

        <div>
          <label className="form-label" htmlFor="sky-sim-weather">
            Clima simulado
          </label>
          <select
            id="sky-sim-weather"
            className="select-field"
            disabled={!simulating}
            value={override?.weatherCode ?? ''}
            onChange={(e) =>
              setOverride({
                minuteOfDay: override?.minuteOfDay ?? minuteOfDay,
                weatherCode: e.target.value === '' ? null : Number(e.target.value),
              })
            }
          >
            {WEATHER_OPTIONS.map((o) => (
              <option key={o.label} value={o.code ?? ''}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <button type="button" className="btn-ghost" onClick={() => setOverride(null)} disabled={!simulating}>
          Volver a la hora real
        </button>
      </div>
    </div>
  );
}
