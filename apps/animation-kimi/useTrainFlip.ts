import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * useTrainFlip — animación "trencito" FLIP para las tarjetas de estado.
 *
 * Ver Todos: 0% = fila (origen)  -> deslizamiento horizontal ->
 *            caída vertical -> 100% = stack (destino natural del DOM).
 * Ver Uno:   MISMO camino exacto en reversa: 0% = stack (origen) ->
 *            subida vertical -> deslizamiento horizontal -> 100% = fila.
 *
 * Todas las tarjetas: delay 0, MISMA velocidad (TRAIN_SPEED), easing linear.
 * La separación entre tarjetas la da la geometría (gaps), nunca se superponen.
 *
 * Uso:
 *   const { stacked, toggle, rowZoneRef, stackZoneRef } = useTrainFlip();
 *   - rowZoneRef  -> div contenedor de la FILA de tarjetas (visible cuando !stacked)
 *   - stackZoneRef-> div contenedor del STACK debajo de "Estado del Sistema"
 *   - cada tarjeta debe llevar el atributo data-train-card
 */
export const TRAIN_SPEED = 550; // px/s, misma para todas las tarjetas

export function useTrainFlip() {
  const [stacked, setStacked] = useState(false);
  const rowZoneRef = useRef<HTMLDivElement>(null);
  const stackZoneRef = useRef<HTMLDivElement>(null);
  const firstRects = useRef<Map<HTMLElement, DOMRect> | null>(null);
  const anims = useRef<Animation[]>([]);

  const toggle = useCallback(() => {
    // Evitar clicks durante el vuelo (las posiciones medidas serían falsas)
    if (anims.current.some((a) => a.playState === 'running')) return;

    // 1. FIRST: medir ANTES del setState (el DOM aún muestra el layout viejo)
    const visibleRoot = stacked ? stackZoneRef.current : rowZoneRef.current;
    if (!visibleRoot) return;
    const cards = Array.from(
      visibleRoot.querySelectorAll<HTMLElement>('[data-train-card]'),
    );
    firstRects.current = new Map(cards.map((c) => [c, c.getBoundingClientRect()]));
    setStacked((s) => !s);
  }, [stacked]);

  useLayoutEffect(() => {
    const first = firstRects.current;
    firstRects.current = null;
    if (!first) return; // render normal, no hay flip pendiente

    // 2. LAST: el DOM ya refleja el layout nuevo (por eso useLayoutEffect)
    const newRoot = stacked ? stackZoneRef.current : rowZoneRef.current;
    const cards = Array.from(
      newRoot?.querySelectorAll<HTMLElement>('[data-train-card]') ?? [],
    );
    anims.current = [];

    cards.forEach((card) => {
      const f = first.get(card);
      if (!f) return;
      const l = card.getBoundingClientRect();
      const dx = f.left - l.left;
      const dy = f.top - l.top;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);

      // 3+4. INVERT + PLAY: velocidad constante, duración ∝ longitud del camino
      const T = ((adx + ady) / TRAIN_SPEED) * 1000;
      // Ida: la fase horizontal dura adx/SPEED. Vuelta: la vertical dura ady/SPEED (espejo).
      const cut = adx + ady === 0 ? 0 : (stacked ? adx : ady) / (adx + ady);

      const keyframes: Keyframe[] = stacked
        ? [ // Ver Todos: primero horizontal, luego caída
            { transform: `translate(${dx}px, ${dy}px) scale(1)` },
            { transform: `translate(0px, ${dy}px) scale(1.04)`, offset: cut },
            { transform: 'translate(0px, 0px) scale(1)' },
          ]
        : [ // Ver Uno: MISMO camino en reversa — primero subida, luego horizontal
            { transform: `translate(${dx}px, ${dy}px) scale(1)` },
            { transform: `translate(${dx}px, 0px) scale(1.04)`, offset: cut },
            { transform: 'translate(0px, 0px) scale(1)' },
          ];

      card.classList.add('train-flying');
      const anim = card.animate(keyframes, {
        duration: T,
        delay: 0, // TODAS arrancan juntas
        easing: 'linear', // misma velocidad => viajan enganchadas como un tren
        fill: 'both',
      });
      anim.onfinish = () => card.classList.remove('train-flying');
      anims.current.push(anim);
    });
  }, [stacked]);

  // Cancelar animaciones si el componente se desmonta a mitad de vuelo
  useEffect(() => () => anims.current.forEach((a) => a.cancel()), []);

  return { stacked, toggle, rowZoneRef, stackZoneRef };
}
