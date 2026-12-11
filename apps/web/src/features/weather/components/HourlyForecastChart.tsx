import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Sunrise, Sunset } from 'lucide-react';
import { monotonePath, type Point } from '../lib/curve';
import { formatWallClock, type Timeline, type TimelineColumn } from '../lib/hourlyTimeline';
import { temperatureColor } from '../lib/temperatureColor';
import { describeWeather } from '../lib/weatherCondition';

interface HourlyForecastChartProps {
  timeline: Timeline;
}

const COLUMN_WIDTH = 68;
const MIN_CHART_HEIGHT = 150;
const LABEL_SPACE = 34; // espacio sobre la curva para la temperatura
const BOTTOM_SPACE = 30; // espacio bajo la curva para la probabilidad de lluvia
const MIN_TEMP_RANGE = 4; // evita aplanar la curva en días de temperatura casi constante
const RAIN_THRESHOLD = 30;
const EDGE_TOLERANCE = 4;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function columnLabel(column: TimelineColumn): string {
  if (column.isNow) return 'Ahora';
  return formatWallClock(column.wallMs);
}

function ColumnHeader({ column }: { column: TimelineColumn }) {
  if (column.kind === 'hour') {
    const { Icon, label, tone } = describeWeather(column.code, column.isDay);
    return (
      <div
        className="forecast-column"
        style={{ width: COLUMN_WIDTH }}
        title={`${columnLabel(column)} · ${label} · ${Math.round(column.temp)} °C`}
      >
        <span
          className={`forecast-time ${column.isNow ? 'forecast-time-now' : column.isPast ? 'forecast-time-past' : ''}`}
        >
          {columnLabel(column)}
        </span>
        <Icon
          className={`forecast-icon ${tone} ${column.isPast ? 'opacity-50' : ''}`}
          role="img"
          aria-label={label}
        />
        <span className="forecast-sun-label" aria-hidden="true" />
      </div>
    );
  }

  const isSunset = column.kind === 'sunset';
  const SunIcon = isSunset ? Sunset : Sunrise;
  const label = isSunset ? 'Puesta del sol' : 'Amanecer';
  return (
    <div className="forecast-column" style={{ width: COLUMN_WIDTH }} title={`${formatWallClock(column.wallMs)} · ${label}`}>
      <span className={`forecast-time ${column.isPast ? 'forecast-time-past' : ''}`}>
        {formatWallClock(column.wallMs)}
      </span>
      <SunIcon
        className={`forecast-icon ${isSunset ? 'text-rose-700' : 'text-amber-600'} ${column.isPast ? 'opacity-60' : ''}`}
        role="img"
        aria-label={label}
      />
      <span className={`forecast-sun-label ${isSunset ? 'text-rose-700' : 'text-amber-700'}`}>{label}</span>
    </div>
  );
}

export function HourlyForecastChart({ timeline }: HourlyForecastChartProps) {
  const { columns, nowIndex } = timeline;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const [chartHeight, setChartHeight] = useState(MIN_CHART_HEIGHT);
  const hasCentered = useRef(false);
  const gradientId = `forecast-gradient-${useId().replace(/:/g, '')}`;
  const [edges, setEdges] = useState({ left: false, right: false });

  const width = columns.length * COLUMN_WIDTH;

  const { points, linePath, areaPath, splitX } = useMemo(() => {
    const temps = columns.map((c) => c.temp);
    let min = Math.min(...temps);
    let max = Math.max(...temps);
    if (max - min < MIN_TEMP_RANGE) {
      const mid = (max + min) / 2;
      min = mid - MIN_TEMP_RANGE / 2;
      max = mid + MIN_TEMP_RANGE / 2;
    }
    const plotHeight = chartHeight - LABEL_SPACE - BOTTOM_SPACE;
    const pts: Point[] = columns.map((c, i) => ({
      x: i * COLUMN_WIDTH + COLUMN_WIDTH / 2,
      y: LABEL_SPACE + (1 - (c.temp - min) / (max - min)) * plotHeight,
    }));
    const line = monotonePath(pts);
    const first = pts[0];
    const last = pts[pts.length - 1];
    const area = first && last ? `${line}L${last.x},${chartHeight}L${first.x},${chartHeight}Z` : '';
    const split =
      nowIndex >= 0 ? nowIndex * COLUMN_WIDTH + COLUMN_WIDTH / 2 : columns[0]?.isPast ? width : 0;
    return { points: pts, linePath: line, areaPath: area, splitX: split };
  }, [chartHeight, columns, nowIndex, width]);

  const updateEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setEdges({
      left: el.scrollLeft > EDGE_TOLERANCE,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - EDGE_TOLERANCE,
    });
  }, []);

  // Al abrir, dejar "Ahora" a un tercio del ancho visible (una sola vez)
  useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (el && nowIndex >= 0 && !hasCentered.current) {
      el.scrollLeft = Math.max(0, nowIndex * COLUMN_WIDTH + COLUMN_WIDTH / 2 - el.clientWidth / 3);
      hasCentered.current = true;
    }
    updateEdges();
  }, [nowIndex, updateEdges]);

  useEffect(() => {
    window.addEventListener('resize', updateEdges);
    return () => window.removeEventListener('resize', updateEdges);
  }, [updateEdges]);

  useLayoutEffect(() => {
    const el = plotRef.current;
    if (!el) return;
    const update = () => setChartHeight(Math.max(MIN_CHART_HEIGHT, el.clientHeight));
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scrollByPage = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * el.clientWidth * 0.8,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  return (
    <div className="forecast-wrap flex min-h-0 flex-1 flex-col">
      {edges.left && (
        <button type="button" className="forecast-arrow left-3" onClick={() => scrollByPage(-1)} aria-label="Horas anteriores">
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      {edges.right && (
        <button type="button" className="forecast-arrow right-3" onClick={() => scrollByPage(1)} aria-label="Horas siguientes">
          <ChevronRight className="h-5 w-5" />
        </button>
      )}

      <div
        ref={scrollerRef}
        className="forecast-scroller flex min-h-0 flex-1 flex-col"
        onScroll={updateEdges}
        role="region"
        aria-label="Previsión de temperatura por hora, de 00:00 a 23:59"
        tabIndex={0}
      >
        <div className="relative flex min-h-0 flex-1 flex-col" style={{ width }}>
          {nowIndex >= 0 && (
            <div className="forecast-now" style={{ left: nowIndex * COLUMN_WIDTH + 2, width: COLUMN_WIDTH - 4 }} />
          )}

          <div className="relative flex">
            {columns.map((c) => (
              <ColumnHeader key={`${c.kind}-${c.wallMs}`} column={c} />
            ))}
          </div>

          <div ref={plotRef} className="relative min-h-[150px] flex-1">
          <svg
            className="absolute left-0 top-0 block"
            width={width}
            height={chartHeight}
            viewBox={`0 0 ${width} ${chartHeight}`}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={width} y2={0}>
                {columns.map((c, i) => (
                  <stop
                    key={`${c.kind}-${c.wallMs}`}
                    offset={(points[i]?.x ?? 0) / width}
                    stopColor={temperatureColor(c.temp)}
                  />
                ))}
              </linearGradient>
              <clipPath id={`${gradientId}-past`}>
                <rect x={0} y={0} width={splitX} height={chartHeight} />
              </clipPath>
              <clipPath id={`${gradientId}-future`}>
                <rect x={splitX} y={0} width={Math.max(0, width - splitX)} height={chartHeight} />
              </clipPath>
            </defs>

            <path d={areaPath} fill={`url(#${gradientId})`} fillOpacity={0.1} />
            {/* Pasado: punteado y atenuado. Futuro: trazo sólido */}
            <path
              d={linePath}
              fill="none"
              stroke={`url(#${gradientId})`}
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray="2 7"
              opacity={0.55}
              clipPath={`url(#${gradientId}-past)`}
            />
            <path
              d={linePath}
              fill="none"
              stroke={`url(#${gradientId})`}
              strokeWidth={3}
              strokeLinecap="round"
              clipPath={`url(#${gradientId}-future)`}
            />

            {columns.map((c, i) => {
              const p = points[i];
              if (!p || c.kind !== 'hour') return null;
              return (
                <g key={c.wallMs}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={c.isNow ? 6 : 4}
                    fill={temperatureColor(c.temp)}
                    stroke="#fff"
                    strokeWidth={c.isNow ? 2.5 : 1.5}
                    opacity={c.isPast ? 0.65 : 1}
                  />
                  <text
                    x={p.x}
                    y={p.y - 14}
                    textAnchor="middle"
                    className={
                      c.isNow
                        ? 'fill-neutral-900 text-[17px] font-semibold'
                        : c.isPast
                          ? 'fill-neutral-400 text-[15px]'
                          : 'fill-neutral-700 text-[15px]'
                    }
                  >
                    {Math.round(c.temp)}°
                  </text>
                  {c.rainProb >= RAIN_THRESHOLD && (
                    <text x={p.x} y={p.y + 22} textAnchor="middle" className="fill-sky-600 text-[11px] font-medium">
                      {c.rainProb}%
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
