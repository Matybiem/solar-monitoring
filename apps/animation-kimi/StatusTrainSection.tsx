import { useTrainFlip } from '../hooks/useTrainFlip';

/* ⚠️ Reemplazá las clases genéricas por tus tokens semánticos de index.css:
   bg-white -> bg-card / surface,  border-gray-200 -> border-line,
   text-gray-500 -> text-label,  badge -> badge-good / status-good, etc. */

interface StatusCardData {
  id: string;
  label: string;
  value: string;
  unit?: string;
  sub: string;
  subClass?: string;
}

const CARDS: StatusCardData[] = [
  { id: 'solar', label: 'Generación Solar', value: '0.1', unit: 'kW', sub: '+12% vs ayer 15:12:00', subClass: 'text-red-700' },
  { id: 'bateria', label: 'Batería', value: '100', unit: '%', sub: 'Estable', subClass: 'text-red-700' },
  { id: 'dispositivo', label: 'Dispositivo', value: 'Online', sub: 'Último: 15:12:00', subClass: 'text-red-700' },
  { id: 'wifi', label: 'Señal Wi-Fi', value: '-55', unit: 'dBm', sub: 'Buena', subClass: 'text-red-700' },
];

function StatusCard({ card, active }: { card: StatusCardData; active?: boolean }) {
  return (
    <div
      data-train-card
      className={[
        'rounded-xl border bg-white p-4 min-w-0', // min-w-0: obligatorio dentro de tu grid minmax
        active ? 'border-blue-600 ring-1 ring-blue-600' : 'border-gray-200',
      ].join(' ')}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[13px] text-gray-500">{card.label}</span>
        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">good</span>
      </div>
      <div className="text-[28px] font-bold leading-none">
        {card.value}
        {card.unit && <span className="text-sm font-normal text-gray-700"> {card.unit}</span>}
      </div>
      <div className={`text-xs mt-1 ${card.subClass ?? ''}`}>{card.sub}</div>
    </div>
  );
}

/**
 * Sección completa: fila de tarjetas + panel Estado del Sistema con el
 * toggle Ver Todos / Ver Uno, y el stack destino debajo del panel.
 *
 * Integración en el Dashboard:
 *   <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-5">
 *     <div className="min-w-0 flex flex-col gap-5">
 *       {!stacked && (
 *         <div ref={rowZoneRef} className="grid grid-cols-4 gap-4">
 *           {cardList}
 *         </div>
 *       )}
 *       ...gráficos Recharts...
 *     </div>
 *     <div className="min-w-0">
 *       <SystemPanel ... />
 *       {stacked && <div ref={stackZoneRef} className="mt-4 flex flex-col gap-4">{cardList}</div>}
 *     </div>
 *   </div>
 */
export default function StatusTrainSection() {
  const { stacked, toggle, rowZoneRef, stackZoneRef } = useTrainFlip();

  const cardList = CARDS.map((c, i) => <StatusCard key={c.id} card={c} active={i === 0} />);

  return (
    <>
      {/* ZONA 1: fila horizontal (arriba, sobre los gráficos) */}
      {!stacked && (
        <div ref={rowZoneRef} className="grid grid-cols-4 gap-4">
          {cardList}
        </div>
      )}

      {/* ZONA 2: columna derecha — panel + stack destino */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 mb-4">
        <h3 className="text-[15px] font-semibold mb-3">Estado del Sistema</h3>
        <div className="flex justify-between text-[13px] py-1.5">
          <span>📶 Wi-Fi</span><span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Conectado</span>
        </div>
        <div className="flex justify-between text-[13px] py-1.5"><span>🔋 Batería</span><span>100%</span></div>
        <div className="flex justify-between text-[13px] py-1.5">
          <span>☁ Nube</span><span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Sincronizado</span>
        </div>
        <div className="flex justify-between text-[13px] py-1.5"><span>🔔 Alertas activas</span><span>0</span></div>
        <div className="text-right mt-2.5">
          <button
            onClick={toggle}
            className="border border-gray-300 rounded-full px-4 py-1.5 text-[13px] bg-white hover:bg-gray-100 transition-colors"
          >
            {stacked ? 'Ver Uno ▴' : 'Ver Todos ▾'}
          </button>
        </div>
      </div>

      {stacked && (
        <div ref={stackZoneRef} className="flex flex-col gap-4">
          {cardList}
        </div>
      )}
    </>
  );
}
