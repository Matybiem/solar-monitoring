import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * useTrenTarjetas — animación "trencito" FLIP para las tarjetas de estado.
 *
 * Ver Todos (ida):    fila (origen) -> deslizamiento horizontal -> caída vertical -> stack (destino).
 * Ver Uno   (vuelta): stack (origen) -> subida vertical -> deslizamiento horizontal -> fila (destino).
 *
 * Velocidad constante (TREN_SPEED), easing linear y separación en esquina:
 * En la vuelta (stack -> fila), la distancia vertical entre tarjetas en la pila
 * (~150 px) es menor que el ancho de las tarjetas en la fila (~380 px). Si todas
 * salieran con delay 0, las de atrás doblarían por la esquina mientras la de
 * adelante aún está cruzando, superponiéndose. Por eso `calcularTiemposTren`
 * añade el `delay` mínimo necesario para que cada tarjeta despeje la esquina
 * (ancho + alto + gap) antes de que entre la siguiente.
 *
 * Proporciones sin deformación:
 * Cada tarjeta vuela mediante un clon en capa `position: fixed` (.tarjeta-volando)
 * animando `translate` + `width`/`height` reales mientras el nodo destino
 * permanece oculto (`visibility: hidden`) ocupando su slot en el layout.
 */
export const TREN_SPEED = 800; // px/s, misma para todas las tarjetas
const MIN_CORNER_GAP = 16;

export interface TarjetaMedida {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PlanVueloTarjeta {
  dx: number;
  dy: number;
  corte: number;
  delayMs: number;
  durationMs: number;
}

/**
 * Calcula `delayMs`, `durationMs` y punto de quiebre `corte` para cada tarjeta
 * evitando superposiciones tanto en la ida (fila -> stack) como en la vuelta (stack -> fila).
 */
export function calcularTiemposTren(
  origen: readonly TarjetaMedida[],
  destino: readonly TarjetaMedida[],
  apilado: boolean,
  speed = TREN_SPEED
): Array<PlanVueloTarjeta | null> {
  const count = Math.min(origen.length, destino.length);
  const planes: Array<PlanVueloTarjeta | null> = new Array(count).fill(null);
  const delaysSec = new Array<number>(count).fill(0);

  if (apilado) {
    // Ida (fila -> stack): entran al tramo vertical en orden n-1 -> 0.
    let nextCornerTime = -Infinity;
    let nextDelay = 0;

    for (let i = count - 1; i >= 0; i--) {
      const f = origen[i];
      const l = destino[i];
      if (!f || !l) continue;

      const adx = Math.abs(f.left - l.left);
      const ady = Math.abs(f.top - l.top);
      if (adx === 0 && ady === 0) continue;

      const hTime = adx / speed;
      let delaySec = 0;

      if (i < count - 1 && Number.isFinite(nextCornerTime)) {
        const fNext = origen[i + 1];
        const lNext = destino[i + 1];
        if (fNext && lNext) {
          // Despeje vertical antes de que la tarjeta `i` alcance la esquina con su borde derecho
          const clearanceY =
            Math.max(f.height, l.height) +
            Math.max(f.width, l.width) +
            MIN_CORNER_GAP;
          const minCornerTime = nextCornerTime + clearanceY / speed;
          delaySec = Math.max(nextDelay, minCornerTime - hTime);
        }
      }

      delaysSec[i] = delaySec;
      nextDelay = delaySec;
      nextCornerTime = delaySec + hTime;
    }
  } else {
    // Vuelta (stack -> fila): entran al tramo horizontal en orden 0 -> n-1.
    let prevCornerTime = -Infinity;
    let prevDelay = 0;

    for (let i = 0; i < count; i++) {
      const f = origen[i];
      const l = destino[i];
      if (!f || !l) continue;

      const adx = Math.abs(f.left - l.left);
      const ady = Math.abs(f.top - l.top);
      if (adx === 0 && ady === 0) continue;

      const vTime = ady / speed;
      let delaySec = 0;

      if (i > 0 && Number.isFinite(prevCornerTime)) {
        const fPrev = origen[i - 1];
        const lPrev = destino[i - 1];
        if (fPrev && lPrev && Math.abs(l.top - lPrev.top) < 2) {
          // Despeje horizontal en la esquina: la tarjeta anterior debe avanzar su
          // ancho máximo + alto (para que al subir la siguiente no roce su borde inferior).
          const clearanceX =
            Math.max(fPrev.width, lPrev.width) +
            Math.max(fPrev.height, lPrev.height) +
            MIN_CORNER_GAP;
          const minCornerTime = prevCornerTime + clearanceX / speed;
          delaySec = Math.max(prevDelay, minCornerTime - vTime);
        }
      }

      delaysSec[i] = delaySec;
      prevDelay = delaySec;
      prevCornerTime = delaySec + vTime;
    }
  }

  for (let i = 0; i < count; i++) {
    const f = origen[i];
    const l = destino[i];
    if (!f || !l) continue;

    const dx = f.left - l.left;
    const dy = f.top - l.top;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    if (adx === 0 && ady === 0) continue;

    const totalDist = adx + ady;
    planes[i] = {
      dx,
      dy,
      corte: (apilado ? adx : ady) / totalDist,
      delayMs: (delaysSec[i] ?? 0) * 1000,
      durationMs: (totalDist / speed) * 1000,
    };
  }

  return planes;
}

interface VueloActivo {
  anim: Animation;
  clone: HTMLElement;
  target: HTMLElement;
}

export function useTrenTarjetas() {
  const [apilado, setApilado] = useState(false);
  // true mientras hay tarjetas en vuelo; permite al layout esperar el fin de la animación
  const [volando, setVolando] = useState(false);
  const filaRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  // Rects del paso FIRST, indexados por orden de aparición en la zona.
  const rectsIniciales = useRef<DOMRect[] | null>(null);
  const vuelosRef = useRef<VueloActivo[]>([]);

  const limpiarVuelos = useCallback(() => {
    for (const vuelo of vuelosRef.current) {
      vuelo.anim.cancel();
      vuelo.target.style.visibility = '';
      vuelo.clone.remove();
    }
    vuelosRef.current = [];
  }, []);

  const alternar = useCallback((): boolean => {
    // Evitar clicks durante el vuelo (las posiciones medidas serían falsas)
    if (vuelosRef.current.some((v) => v.anim.playState === 'running')) return false;

    // 1. FIRST: medir ANTES del setState (el DOM aún muestra el layout viejo)
    const zonaVisible = apilado ? stackRef.current : filaRef.current;
    if (!zonaVisible) return false;
    const tarjetas = Array.from(
      zonaVisible.querySelectorAll<HTMLElement>('[data-tarjeta-tren]'),
    );
    rectsIniciales.current = tarjetas.map((c) => c.getBoundingClientRect());
    // Marcar el vuelo en el mismo batch que el cambio de layout: el primer render ya lo ve activo
    setVolando(true);
    setApilado((s) => !s);
    return true;
  }, [apilado]);

  useLayoutEffect(() => {
    const primero = rectsIniciales.current;
    rectsIniciales.current = null;
    if (!primero) return; // render normal, no hay flip pendiente

    limpiarVuelos();

    // 2. LAST: el DOM ya refleja el layout nuevo (por eso useLayoutEffect)
    const zonaNueva = apilado ? stackRef.current : filaRef.current;
    const tarjetas = Array.from(
      zonaNueva?.querySelectorAll<HTMLElement>('[data-tarjeta-tren]') ?? [],
    );
    const destinos = tarjetas.map((t) => t.getBoundingClientRect());
    const planes = calcularTiemposTren(primero, destinos, apilado);

    tarjetas.forEach((tarjeta, i) => {
      const f = primero[i]; // emparejado por orden, no por identidad del nodo
      const l = destinos[i];
      const plan = planes[i];
      if (!f || !l || !plan) return;
      if (typeof tarjeta.animate !== 'function') return;

      const { dx, dy, corte, delayMs, durationMs } = plan;

      const clone = tarjeta.cloneNode(true) as HTMLElement;
      clone.setAttribute('aria-hidden', 'true');
      clone.tabIndex = -1;
      clone.classList.add('tarjeta-volando');
      clone.style.left = `${l.left}px`;
      clone.style.top = `${l.top}px`;
      clone.style.width = `${f.width}px`;
      clone.style.height = `${f.height}px`;

      document.body.appendChild(clone);
      tarjeta.style.visibility = 'hidden';

      const keyframes: Keyframe[] = apilado
        ? [
            // Ver Todos: primero horizontal, luego caída
            { transform: `translate(${dx}px, ${dy}px)`, width: `${f.width}px`, height: `${f.height}px` },
            { transform: `translate(0px, ${dy}px)`, offset: corte },
            { transform: 'translate(0px, 0px)', width: `${l.width}px`, height: `${l.height}px` },
          ]
        : [
            // Ver Uno: MISMO camino en reversa — primero subida, luego horizontal
            { transform: `translate(${dx}px, ${dy}px)`, width: `${f.width}px`, height: `${f.height}px` },
            { transform: `translate(${dx}px, 0px)`, offset: corte },
            { transform: 'translate(0px, 0px)', width: `${l.width}px`, height: `${l.height}px` },
          ];

      const anim = clone.animate(keyframes, {
        duration: durationMs,
        delay: delayMs,
        easing: 'linear',
        fill: 'both',
      });

      const vuelo: VueloActivo = { anim, clone, target: tarjeta };
      anim.onfinish = () => {
        tarjeta.style.visibility = '';
        anim.cancel();
        clone.remove();
        vuelosRef.current = vuelosRef.current.filter((v) => v !== vuelo);
        if (vuelosRef.current.length === 0) setVolando(false);
      };
      vuelosRef.current.push(vuelo);
    });

    setVolando(vuelosRef.current.length > 0);
  }, [apilado, limpiarVuelos]);

  // Cancelar animaciones y limpiar clones si el componente se desmonta a mitad de vuelo
  useEffect(() => () => limpiarVuelos(), [limpiarVuelos]);

  return { apilado, volando, alternar, filaRef, stackRef };
}
