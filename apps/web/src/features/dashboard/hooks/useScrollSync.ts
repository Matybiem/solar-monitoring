import { useCallback, useMemo, useRef } from 'react';

/** Registra un contenedor desplazable; devuelve la función para desregistrarlo. */
export type RegisterScroller = (el: HTMLDivElement) => () => void;

/**
 * Une el scroll horizontal de varios contenedores: al desplazar uno, el resto
 * copia su `scrollLeft`. Todas las gráficas comparten el mismo dominio X y ancho,
 * por lo que igual `scrollLeft` equivale al mismo instante de tiempo.
 */
export function useScrollSync(): RegisterScroller {
  const scrollers = useRef(new Set<HTMLDivElement>());
  // Elementos movidos por código: su próximo evento 'scroll' no debe propagarse.
  const programmatic = useRef(new WeakSet<HTMLDivElement>());

  return useMemo<RegisterScroller>(
    () => (el) => {
      const onScroll = () => {
        if (programmatic.current.has(el)) {
          programmatic.current.delete(el);
          return;
        }
        for (const other of scrollers.current) {
          if (other === el || other.scrollLeft === el.scrollLeft) continue;
          const before = other.scrollLeft;
          other.scrollLeft = el.scrollLeft;
          // Solo habrá evento 'scroll' si la posición realmente cambió (puede quedar limitada)
          if (other.scrollLeft !== before) programmatic.current.add(other);
        }
      };
      scrollers.current.add(el);
      el.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        el.removeEventListener('scroll', onScroll);
        scrollers.current.delete(el);
      };
    },
    []
  );
}

/** Ref callback del contenedor desplazable de una gráfica; lo registra en el sync si existe. */
export function useScrollerRef(registerScroller?: RegisterScroller) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const unregister = useRef<(() => void) | null>(null);

  const setScrollEl = useCallback(
    (el: HTMLDivElement | null) => {
      unregister.current?.();
      unregister.current = null;
      scrollRef.current = el;
      if (el && registerScroller) unregister.current = registerScroller(el);
    },
    [registerScroller]
  );

  return { scrollRef, setScrollEl };
}
