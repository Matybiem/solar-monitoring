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
 * Tamaño: durante el vuelo la tarjeta conserva su tamaño ORIGEN vía
 * compensación de escala (FLIP); recién al terminar la animación se quita
 * el transform y adopta su tamaño natural del slot destino, calculado por
 * el layout del contenedor junto a sus hermanos.
 *
 * Nota de implementación: en React las tarjetas NO se mueven entre zonas
 * (se desmontan y remontan como nodos nuevos), a diferencia del demo vanilla
 * que usa appendChild. Por eso el FIRST se guarda INDEXADO POR ORDEN de
 * aparición y el LAST empareja por índice, nunca por identidad del nodo.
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
  // Rects del paso FIRST, indexados por orden de aparición en la zona.
  const rectsIniciales = useRef<DOMRect[] | null>(null);
  const animaciones = useRef<Animation[]>([]);

  const alternar = useCallback((): boolean => {
    // Evitar clicks durante el vuelo (las posiciones medidas serían falsas)
    if (animaciones.current.some((a) => a.playState === 'running')) return false;

    // 1. FIRST: medir ANTES del setState (el DOM aún muestra el layout viejo)
    const zonaVisible = apilado ? stackRef.current : filaRef.current;
    if (!zonaVisible) return false;
    const tarjetas = Array.from(
      zonaVisible.querySelectorAll<HTMLElement>('[data-tarjeta-tren]'),
    );
    rectsIniciales.current = tarjetas.map((c) => c.getBoundingClientRect());
    setApilado((s) => !s);
    return true;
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

    tarjetas.forEach((tarjeta, i) => {
      const f = primero[i]; // emparejado por orden, no por identidad del nodo
      if (!f) return;
      const l = tarjeta.getBoundingClientRect();
      const dx = f.left - l.left;
      const dy = f.top - l.top;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);

      // Compensación de escala: la caja de layout ya es la del slot destino,
      // pero visualmente la tarjeta conserva el tamaño origen durante todo
      // el vuelo (transform-origin: top left en .tarjeta-volando).
      const sx = l.width > 0 ? f.width / l.width : 1;
      const sy = l.height > 0 ? f.height / l.height : 1;
      const escala = `scale(${sx}, ${sy})`;

      // 3+4. INVERT + PLAY: velocidad constante, duración ∝ longitud del camino
      const T = ((adx + ady) / TREN_SPEED) * 1000;
      // Ida: la fase horizontal dura adx/SPEED. Vuelta: la vertical dura ady/SPEED (espejo).
      const corte = adx + ady === 0 ? 0 : (apilado ? adx : ady) / (adx + ady);

      const keyframes: Keyframe[] = apilado
        ? [ // Ver Todos: primero horizontal, luego caída
            { transform: `translate(${dx}px, ${dy}px) ${escala}` },
            { transform: `translate(0px, ${dy}px) ${escala}`, offset: corte },
            { transform: `translate(0px, 0px) ${escala}` },
          ]
        : [ // Ver Uno: MISMO camino en reversa — primero subida, luego horizontal
            { transform: `translate(${dx}px, ${dy}px) ${escala}` },
            { transform: `translate(${dx}px, 0px) ${escala}`, offset: corte },
            { transform: `translate(0px, 0px) ${escala}` },
          ];

      tarjeta.classList.add('tarjeta-volando');
      const anim = tarjeta.animate(keyframes, {
        duration: T,
        delay: 0, // TODAS arrancan juntas
        easing: 'linear', // misma velocidad => viajan enganchadas
        fill: 'both',
      });
      anim.onfinish = () => {
        // Al llegar: quitar el transform => la tarjeta se acomoda a su
        // tamaño natural del slot destino (layout con sus hermanos).
        anim.cancel();
        tarjeta.classList.remove('tarjeta-volando');
        animaciones.current = animaciones.current.filter((a) => a !== anim);
      };
      animaciones.current.push(anim);
    });
  }, [apilado]);

  // Cancelar animaciones si el componente se desmonta a mitad de vuelo
  useEffect(() => () => animaciones.current.forEach((a) => a.cancel()), []);

  return { apilado, alternar, filaRef, stackRef };
}
