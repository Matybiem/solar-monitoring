import { useEffect, useMemo, useRef, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isSameDay,
  isSameMonth,
  isSameWeek,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';

interface DayPickerProps {
  value: Date;
  onChange: (day: Date) => void;
  /** Último día seleccionable (por defecto, hoy) */
  maxDate?: Date;
}

const WEEK_OPTIONS = { weekStartsOn: 1 as const, locale: es };

export function DayPicker({ value, onChange, maxDate }: DayPickerProps) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => startOfMonth(value));
  const rootRef = useRef<HTMLDivElement>(null);
  const max = startOfDay(maxDate ?? new Date());

  // Al reabrir, mostrar el mes del día seleccionado
  useEffect(() => {
    if (open) setMonth(startOfMonth(value));
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), WEEK_OPTIONS),
        end: endOfWeek(endOfMonth(month), WEEK_OPTIONS),
      }),
    [month]
  );

  const weekdayLabels = useMemo(
    () => days.slice(0, 7).map((d) => format(d, 'EEE', { locale: es }).replace('.', '')),
    [days]
  );

  const canGoNext = !isAfter(startOfMonth(addMonths(month, 1)), max);

  return (
    <div ref={rootRef} className="day-picker">
      <button
        type="button"
        className="day-picker-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <CalendarDays className="w-4 h-4" aria-hidden="true" />
        <span>{format(value, "EEE d 'de' MMMM yyyy", { locale: es })}</span>
      </button>

      {open && (
        <div className="day-picker-popover" role="dialog" aria-label="Seleccionar día">
          <div className="day-picker-nav">
            <button
              type="button"
              className="day-picker-arrow"
              onClick={() => setMonth((m) => addMonths(m, -1))}
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="day-picker-month">{format(month, 'LLLL yyyy', { locale: es })}</span>
            <button
              type="button"
              className="day-picker-arrow"
              onClick={() => setMonth((m) => addMonths(m, 1))}
              disabled={!canGoNext}
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="day-picker-grid">
            {weekdayLabels.map((label, i) => (
              <span key={label} className={`day-picker-weekday${i >= 5 ? ' day-picker-muted' : ''}`}>
                {label}
              </span>
            ))}
            {days.map((d, i) => {
              const selected = isSameDay(d, value);
              const disabled = isAfter(d, max);
              const outside = !isSameMonth(d, month);
              const weekend = d.getDay() === 0 || d.getDay() === 6;
              const inSelectedWeek = isSameWeek(d, value, WEEK_OPTIONS);
              const isToday = isSameDay(d, new Date());
              return (
                <button
                  key={d.toISOString()}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  aria-label={format(d, "d 'de' MMMM yyyy", { locale: es })}
                  onClick={() => {
                    onChange(startOfDay(d));
                    setOpen(false);
                  }}
                  className={[
                    'day-picker-cell',
                    inSelectedWeek ? 'day-picker-week' : '',
                    inSelectedWeek && i % 7 === 0 ? 'rounded-l-full' : '',
                    inSelectedWeek && i % 7 === 6 ? 'rounded-r-full' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <span
                    className={[
                      'day-picker-day',
                      selected ? 'day-picker-selected' : '',
                      !selected && (outside || weekend || disabled) ? 'day-picker-muted' : '',
                      isToday && !selected ? 'day-picker-today' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {d.getDate()}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="day-picker-today-link"
            onClick={() => {
              onChange(startOfDay(new Date()));
              setOpen(false);
            }}
          >
            Ir a hoy
          </button>
        </div>
      )}
    </div>
  );
}
