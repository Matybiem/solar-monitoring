import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { describeWeather } from '@/features/weather/lib/weatherCondition';
import { useSky } from '../hooks/useSky';

/** Posición como fracción (0–1) del recorrido disponible: la burbuja siempre queda pegada a un borde. */
interface BubblePosition {
  x: number;
  y: number;
}

const STORAGE_KEY = 'solar.sky-bubble';
const BUBBLE_SIZE = 44;
const EDGE_MARGIN = 12;
const DRAG_THRESHOLD_PX = 4;
const DEFAULT_POSITION: BubblePosition = { x: 1, y: 1 };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function loadPosition(): BubblePosition {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_POSITION;
    const parsed = JSON.parse(raw) as Partial<BubblePosition>;
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      return { x: clamp01(parsed.x), y: clamp01(parsed.y) };
    }
  } catch {
    // almacenamiento no disponible o dato corrupto: usar la posición por defecto
  }
  return DEFAULT_POSITION;
}

function savePosition(position: BubblePosition) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(position));
  } catch {
    // sin almacenamiento (modo privado): la posición solo dura la sesión
  }
}

interface Travel {
  width: number;
  height: number;
}

const travelArea = (): Travel => ({
  width: Math.max(1, window.innerWidth - BUBBLE_SIZE - 2 * EDGE_MARGIN),
  height: Math.max(1, window.innerHeight - BUBBLE_SIZE - 2 * EDGE_MARGIN),
});

/** Pega la burbuja al borde más cercano manteniendo su posición a lo largo de ese borde. */
function snapToNearestEdge(position: BubblePosition, travel: Travel): BubblePosition {
  const distances = [
    { edge: 'left', d: position.x * travel.width },
    { edge: 'right', d: (1 - position.x) * travel.width },
    { edge: 'top', d: position.y * travel.height },
    { edge: 'bottom', d: (1 - position.y) * travel.height },
  ];
  const nearest = distances.reduce((a, b) => (b.d < a.d ? b : a));
  switch (nearest.edge) {
    case 'left':
      return { x: 0, y: position.y };
    case 'right':
      return { x: 1, y: position.y };
    case 'top':
      return { x: position.x, y: 0 };
    default:
      return { x: position.x, y: 1 };
  }
}

interface DragState {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startPosition: BubblePosition;
  moved: boolean;
}

/**
 * Burbuja decorativa con el ícono del clima actual. Flota sobre toda la app (independiente del
 * scroll y de la página), se arrastra libremente y al soltarla se pega al borde más cercano.
 * También se puede mover con las flechas del teclado.
 */
export function SkyBubble() {
  const { condition } = useSky();
  const [position, setPosition] = useState<BubblePosition>(loadPosition);
  const [travel, setTravel] = useState<Travel>(travelArea);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<DragState | null>(null);

  useEffect(() => {
    const onResize = () => setTravel(travelArea());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const commit = useCallback((next: BubblePosition) => {
    setPosition(next);
    savePosition(next);
  }, []);

  if (!condition) return null;

  const { Icon, label, tone } = describeWeather(condition.code, condition.isDay);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPosition: position,
      moved: false,
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const state = drag.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startClientX;
    const dy = e.clientY - state.startClientY;
    if (!state.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    state.moved = true;
    setDragging(true);
    setPosition({
      x: clamp01(state.startPosition.x + dx / travel.width),
      y: clamp01(state.startPosition.y + dy / travel.height),
    });
  };

  const endDrag = (e: PointerEvent<HTMLButtonElement>) => {
    const state = drag.current;
    if (!state || state.pointerId !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (state.moved) commit(snapToNearestEdge(position, travel));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, BubblePosition> = {
      ArrowLeft: { x: 0, y: position.y },
      ArrowRight: { x: 1, y: position.y },
      ArrowUp: { x: position.x, y: 0 },
      ArrowDown: { x: position.x, y: 1 },
    };
    const next = moves[e.key];
    if (!next) return;
    e.preventDefault();
    commit(next);
  };

  return (
    <button
      type="button"
      className={`sky-bubble${dragging ? ' sky-bubble-dragging' : ''}`}
      style={{
        width: BUBBLE_SIZE,
        height: BUBBLE_SIZE,
        left: EDGE_MARGIN + position.x * travel.width,
        top: EDGE_MARGIN + position.y * travel.height,
      }}
      aria-label={`Clima actual: ${label}. Usa las flechas del teclado para moverlo a otro borde.`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
    >
      <Icon className={`h-6 w-6 ${tone}`} aria-hidden="true" />
    </button>
  );
}
