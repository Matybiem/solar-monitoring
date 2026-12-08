import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * useTrenTarjetas — animación "trencito" FLIP para las tarjetas de estado.
 *
 * Ver Todos: 0% = fila (origen) -> deslizamiento horizontal ->
 *            caída vertical -> 100% = stack (destino natural del DOM).
 * Ver Uno:   MISMO camino exacto en reversa: 0% = stack (origen) ->
 *            subida vertical -> deslizamiento horizontal -> 100% = fila.
 *
 * Todas las tarjetas: delay 0, MISMA velocidad (TREN_SPEED), easing linear.
 * La separación entre tarjetas la da la geometría (gaps), nunca se superponen.
 *
 * Uso:
 *   const { apilado, alternar, filaRef, stackRef } = useTrenTarjetas();
 *   - filaRef  -> div contenedor de la FILA de tarjetas (visible cuando !apilado)
 *   - stackRef -> div contenedor del STACK debajo de "Estado del Sistema"
 *   - cada tarjeta debe llevar el atributo data-tarjeta-tren
 */
export const TREN_SPEED = 550; // px/s, misma para todas las tarjetas

export function useTrenTarjetas() {
  const [apilado, setApilado] = useState(false);
  const filaRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const rectsIniciales = useRef<Map<HTMLElement, DOMRect> | null>(null);
  const animaciones = useRef<Animation[]>([]);

  const alternar = useCallback(() => {
    // Evitar clicks durante el vuelo (las posiciones medidas serían falsas)
    if (animaciones.current.some((a) => a.playState === 'running')) return;

    // 1. FIRST: medir ANTES del setState (el DOM aún muestra el layout viejo)
    const zonaVisible = apilado ? stackRef.current : filaRef.current;
    if (!zonaVisible) return;
    const tarjetas = Array.from(
      zonaVisible.querySelectorAll<HTMLElement>('[data-tarjeta-tren]'),
    );
    rectsIniciales.current = new Map(tarjetas.map((c) => [c, c.getBoundingClientRect()]));
    setApilado((s) => !s);
  }, [apilado]);

  useLayoutEffect(() => {
    const primero = rectsIniciales.current;
    rectsIniciales.current = null;
    if (!primero) return; // render normal, no hay flip pendiente

    // 2. LAST: el DOM ya refleja el layout nuevo (por eso useLayoutEffect)
    const zonaNueva = apilado ? stackRef.current : filaRef.current;
    const tarjetas = Array.from(
      zonaNueva?.querySelectorAll<HTMLElement>('[data-tarjeta-tren]') ?? [],
    );
    animaciones.current = [];

    tarjetas.forEach((tarjeta) => {
      const f = primero.get(tarjeta);
      if (!f) return;
      const l = tarjeta.getBoundingClientRect();
      const dx = f.left - l.left;
      const dy = f.top - l.top;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);

      // 3+4. INVERT + PLAY: velocidad constante, duración ∝ longitud del camino
      const T = ((adx + ady) / TREN_SPEED) * 1000;
      // Ida: la fase horizontal dura adx/SPEED. Vuelta: la vertical dura ady/SPEED (espejo).
      const corte = adx + ady === 0 ? 0 : (apilado ? adx : ady) / (adx + ady);

      const keyframes: Keyframe[] = apilado
        ? [ // Ver Todos: primero horizontal, luego caída
            { transform: `translate(${dx}px, ${dy}px) scale(1)` },
            { transform: `translate(0px, ${dy}px) scale(1.04)`, offset: corte },
            { transform: 'translate(0px, 0px) scale(1)' },
          ]
        : [ // Ver Uno: MISMO camino en reversa — primero subida, luego horizontal
            { transform: `translate(${dx}px, ${dy}px) scale(1)` },
            { transform: `translate(${dx}px, 0px) scale(1.04)`, offset: corte },
            { transform: 'translate(0px, 0px) scale(1)' },
          ];

      tarjeta.classList.add('tarjeta-volando');
      const anim = tarjeta.animate(keyframes, {
        duration: T,
        delay: 0, // TODAS arrancan juntas
        easing: 'linear', // misma velocidad => viajan enganchadas
        fill: 'both',
      });
      anim.onfinish = () => tarjeta.classList.remove('tarjeta-volando');
      animaciones.current.push(anim);
    });
  }, [apilado]);

  // Cancelar animaciones si el componente se desmonta a mitad de vuelo
  useEffect(() => () => animaciones.current.forEach((a) => a.cancel()), []);

  return { apilado, alternar, filaRef, stackRef };
}
