# Changelog / Registro de Cambios

**Estado:** v1.0 — Solar Monitoring

---

## Propósito del documento

Historial cronológico de cambios notables para **usuarios y desarrolladores**. Formato: **Keep a Changelog** + **SemVer**.

---

## Formato y convenciones

### Versiones (Semantic Versioning)
- **MAJOR** (`X.0.0`): Cambios incompatibles (breaking changes)
- **MINOR** (`0.X.0`): Funcionalidad nueva backward-compatible
- **PATCH** (`0.0.X`): Bug fixes backward-compatible
- **Pre-release:** `1.0.0-alpha.1`, `1.0.0-beta.2`, `1.0.0-rc.1`

### Categorías (en orden)
| Categoría | Emoji | Qué incluye |
|-----------|-------|-------------|
| `Added` | ✨ | Nueva funcionalidad |
| `Changed` | 🔄 | Cambios en funcionalidad existente |
| `Deprecated` | ⚠️ | Funcionalidad que se eliminará |
| `Removed` | 🗑️ | Funcionalidad eliminada |
| `Fixed` | 🐛 | Corrección de bugs |
| `Security` | 🔒 | Vulnerabilidades corregidas |
| `Performance` | ⚡ | Mejoras de rendimiento |
| `Infrastructure` | 🏗️ | CI/CD, deps, tooling, docs |

---

## Changelog del proyecto

## [Unreleased] - En desarrollo (main branch)

### Added
- Estructura inicial de documentación (SRS, Architecture, Data Model, API Spec, Firmware, ADRs, Roadmap, Changelog, Project Context, Glossary)
- Stack web aceptado: React, TypeScript, Vite
- Stack embebido: ESP-IDF v5.2, ESP32-C3 Super Mini
- Cloud MVP: Firebase Realtime Database (plan Spark)
- Diseño visual: Fluent Design System (Microsoft 365 style)
- Grid responsive: Desktop 12, Tablet 8, Mobile 4
- ADRs 001-014 registrados
- Diagrama de sistema actualizado con hardware vigente (12V LiFePO₄, INA219 battery 0x41) en `docs/06-firmware-design.md` §13.7
- Diagrama de cableado eléctrico — batería 12V, solar charge controller, conexiones (masa común) en `docs/06-firmware-design.md` §13.8
- Corrección de diseño GND: GND INA219/ESP32 → BAT− obligatorio; caso USB controller documentado como acoplamiento parasit (§13.7, §13.8)
- **Gráfico "Señal Wi-Fi" (RSSI, dBm):** `WifiChart.tsx` en el dashboard, seleccionable al presionar la stat-card "Señal Wi-Fi" y visible en "Ver Todos"; mismo patrón de eje Y fijo + X desplazable, ventana de 24 h y downsampling Min-Max.
- **Scroll sincronizado en "Ver Todos":** hook `useScrollSync` (`features/dashboard/hooks/useScrollSync.ts`); al desplazar una gráfica, las demás copian su `scrollLeft` (mismo dominio X y ancho).
- **Gráfico "Dispositivo" (Online/Offline vs tiempo):** `DeviceStatusChart.tsx`, seleccionable desde la stat-card "Dispositivo" (ahora última) y visible en "Ver Todos". El estado se deriva de la telemetría histórica: sin muestras por más de 60 s (mismo criterio de `useTelemetry`) = offline (`deviceStatusSeries.ts`).
- **"Ver Uno": el gráfico se expande al terminar la animación de las tarjetas:** `useTrenTarjetas` expone `volando`; el dashboard mantiene la columna lateral mientras hay tarjetas en vuelo.
- **Cielo ambiental y burbuja del clima (ADR-018):** el `content-panel` de todas las páginas tiene un degradado que simula el cielo según la hora (anclado al amanecer/atardecer reales; respaldo calculado si no hay pronóstico) y cambia lentamente. Burbuja flotante con solo el ícono del clima: arrastrable, se pega al borde más cercano y recuerda su posición. Simulador de hora y clima en Configuración (solo desarrollo). Código en `features/sky/`. La transición del cielo ignora `prefers-reduced-motion` por decisión explícita.
- **Página "Clima" — previsión de hoy (00:00–23:59):** gráfico de temperatura por hora en °C (`features/weather/components/HourlyForecastChart.tsx`) con curva suave en degradado por temperatura, horas pasadas punteadas y atenuadas, "Ahora" resaltado, íconos de condición día/noche (lucide), probabilidad de lluvia, columnas de amanecer y puesta del sol, y scroll horizontal con flechas. Tarjetas de temperatura, humedad, nubosidad e índice UV con datos reales y skeleton de carga. Fuente aislada en `features/weather/api/forecast.ts`. Basado en la propuesta de Kimi (`clima-kimi/`), adaptada a las convenciones del proyecto.
- **ADR-017:** Open-Meteo reemplaza a OpenWeatherMap One Call 3.0 como proveedor del clima (ADR-012 pasa a Superseded). Uso no comercial con atribución CC BY 4.0 visible en la página.
- **Skeleton loaders:** reemplazan los textos "Cargando..." por placeholders con shimmer que imitan el layout (`shared/ui/skeleton.tsx`: `Skeleton`, `SkeletonRegion`, `StatCardSkeleton`, `ChartSkeleton`, `MetricCardSkeleton`) en Dashboard, sus 4 gráficas, Estado del Dispositivo e Histórico (`HistoricalSkeleton`). Accesibles con `role="status"` + texto `sr-only`.
- **Página "Histórico" (análisis diario):** análisis del día 00:00–23:59 (por defecto hoy) con selector de día tipo calendario en la esquina superior derecha (`?fecha=YYYY-MM-DD` en la URL) y tarjetas en masonry (CSS columns, alto independiente por tarjeta): KPIs (energía, pico, SoC, disponibilidad, Wi-Fi), generación por hora, intervalos de generación, SoC min/prom/máx por hora, balance carga/descarga, disponibilidad online/offline (gráfico de torta + mayores cortes), señal Wi-Fi y registros extremos. Lógica pura en `features/historical/lib/dailyAnalytics.ts` (promedios ponderados por tiempo; gap > 60 s = offline).
- **Cambio de vista diferido:** "Ver Todos"/"Ver Uno" montan los gráficos al terminar el vuelo de las tarjetas (`modoVisible` en el dashboard), para que el render de Recharts no compita con la animación.
- **Corriente de batería en el gráfico:** `BatteryChart` invierte el signo de `battery_current` solo al graficar (como `solar_power` en `SolarChart`), para mostrar + = carga y - = descarga; el dato crudo en Firebase no cambia.
- **Reglas de comportamiento de gráficas Recharts (ADR-015):** Scroll horizontal con contenedor `overflow-x: auto` + `LINE_CHART_WIDTH` fijo, `XAxis` con `type="number"`, `dataKey="timestamp"` y `domain` de ventana 24 h.
- **Caché deslizante + fetch incremental + downsampling Min-Max (ADR-016):**
  - `apps/web/src/features/dashboard/api/telemetryCache.ts`: caché L1 (memoria) + L2 (`IndexedDB` por buckets horarios) con poda binaria por extremos (`pruneWindow`) y merge rápido `O(K)` (`mergeSortedPoints`).
  - `apps/web/src/shared/lib/downsample.ts`: utilidad pura `downsampleMinMax` reutilizable con soporte multi-métrica.
  - `apps/web/src/features/dashboard/components/chartTimeAxis.ts`: helper compartido para dominio y ticks de eje X cada 5 min.
  - Tests unitarios en `telemetryCache.test.ts` y `downsample.test.ts`.

### Changed
- `useHistoricalData.ts`: `limit` actualizado de `2880` a `86400` (24 h con muestreo cada 1 s) usando `fetchIncrementalHistoricalTelemetry` para consultar solo deltas en los extremos.
- `SolarChart.tsx` y `BatteryChart.tsx`: eliminados `useState` y doble `.sort()` locales; ahora consumen directamente la ventana deslizante podada con `useMemo`, `downsampleMinMax` (`MAX_CHART_POINTS = 2500`) e `isAnimationActive={false}`.

### Performance
- ⚡ Reducción de tráfico Firebase y latencia de recarga: los polls de 30 s y recargas F5 descargan solo el delta desde el último timestamp cacheado en lugar de re-descargar hasta 86 400 puntos.
- ⚡ Reducción de carga SVG en Recharts de hasta ~86 400 nodos a ≤ 2 500 puntos preservando picos y valles.

### Fixed
- `useTrenTarjetas.ts` y `.tarjeta-volando` (`index.css`): reemplazada la compensación con `scale(sx, sy)` (que deformaba tipografía y badges entre fila y pila) por clones en capa `position: fixed` que animan `translate` + `width`/`height` reales manteniendo proporciones 1:1.
- Firmware: timestamp de telemetría ahora usa `time(NULL)` (Unix epoch vía SNTP) en vez de milisegundos-since-boot; el dashboard ya no muestra "Offline"/"Invalid Date".
- Dashboard: `useTelemetry` ahora aplana la estructura anidada de Firebase (`telemetry/<epoch>/<push-id>/fields`) y calcula `isOnline` desde la frescura del timestamp con timeout de 60 s.
- INA219: escritura explícita del registro CONFIG (0x399F) en `ina219_init()` para forzar modo continuo y evitar Power-Down en módulos clon (lecturas de 0V).
- Adquisición: propagación de errores en `acquisition_read_all()` para que fallos de sensor no queden ocultos y salten `ESP_ERROR_CHECK` en `main.c`.
- **Build de producción en blanco (`forwardRef` undefined):** el ciclo de chunks `vendor → charts → ui → vendor` dejaba React sin inicializar al ejecutarse `lucide-react`. Causa: `manualChunks` en forma de objeto asignaba `scheduler` (dependencia de `react-dom`, usado por Recharts vía Portal) al chunk `charts`. Se reemplazó por una función que fuerza `scheduler` (+ `react`/`react-dom`/`@tanstack/react-query`) en `vendor` (`apps/web/vite.config.ts`).
- **Gráficos del Dashboard no se estiraban al fondo del panel:** la cadena `min-h-screen → flex-1 → h-full` pierde definiteness y el `%` se resolvía como `auto` (card de 370px, SVG fijo en 300px). Ahora `.content-panel` es `flex flex-col`, la raíz del dashboard crece con `flex-[1_0_auto]` (sin recortar en pantallas bajas) y los 4 gráficos aceptan `fillHeight`: en modo "Ver Uno" el `ResponsiveContainer` usa `height="100%"` de la cadena flex definida; en modo "Ver Todos" se mantiene el alto fijo de 300px (con `100%` en altura indefinida, Recharts entraba en loop de medición y el primer gráfico se estiraba a ~823px).
- **Gráfico de Clima hasta el fondo del panel (mismo patrón):** la raíz de la página y la sección "Previsión de hoy" son flex column (`flex-[1_0_auto]` / `flex-1 min-h-0`) y `HourlyForecastChart` mide su contenedor con `ResizeObserver` (mínimo 150px) para que la curva use todo el alto disponible; el SVG va absoluto dentro del wrapper para no bloquear el alto de la raíz al achicar la ventana.

### Security
- 

---

## [0.1.0] - 2024-11-20 — **Documentación inicial**

### Added
- ✨ SRS completo: requisitos funcionales (RF-001 a RF-015) y no-funcionales (RNF-001 a RNF-019)
- ✨ Project Charter: objetivos, alcance, stakeholders, riesgos, KPIs
- ✨ Arquitectura v1.0: 3 capas (embebida, cloud, presentación), diagrama contexto C4
- ✨ Data Model v1.0: Device, Telemetry, WeatherCache, AggregatedDaily; Firebase Rules
- ✨ API Spec v1.0: Firebase Realtime DB patterns, Weather API, TypeScript types
- ✨ Firmware Design v1.0: modular por capas, FreeRTOS tasks, Deep Sleep duty-cycling, NVS encrypted, OTA v2 plan
- ✨ ADRs 001-014: arquitectura modular, Firebase backend, listeners tiempo real, deep sleep, Fluent Design, grid 12-col, estructura Firebase, seguridad MVP, testing trophy, monorepo Turborepo
- ✨ Roadmap v1.0: MVP Q1 2025, Next Q2-Q4 2025, Later visionario
- ✨ Project Context: stack, fuentes de verdad, notas de planificación
- ✨ Glossary: 13 términos clave (ESP32-C3, INA219, IoT, Telemetría, SoC, RSSI, MVP, SRS, ADR)

### Changed
- 

### Fixed
- 

### Security
- 🔒 Firebase Rules MVP: read público, write restringido por deviceId
- 🔒 NVS encrypted para credenciales dispositivo
- 🔒 Secure Boot + Flash Encryption planificados para producción

### Performance
- ⚡ Duty-cycling: 30s activo / 5min deep sleep (ESP32-C3 10-20µA)

### Infrastructure
- 🏗️ Monorepo Turborepo: apps/web, apps/firmware, packages/*
- 🏗️ CI/CD: GitHub Actions (lint, typecheck, test, build, deploy preview)
- 🏗️ Firebase Hosting para dashboard

---

## [0.0.1] - 2024-11-20 — **Scaffold inicial**

### Added
- ✨ Repositorio inicial con estructura de carpetas
- ✨ Documentación base organizando SRS existente
- ✨ Stack web aceptado registrado (React, TypeScript, Vite)

---

## Guía de mantenimiento

### Cuándo actualizar
- **En cada PR:** El autor añade entradas en `[Unreleased]` bajo la categoría correcta
- **En release:** El maintainer mueve `[Unreleased]` → `[X.Y.Z] - YYYY-MM-DD`, limpia vacío, tagea en Git

### Automatización recomendada
- **GitHub Action:** `changelog-generator` desde PR labels (`feat`, `fix`, `docs`, `perf`, `security`)
- **Release Drafter:** Genera borrador de release notes automáticamente
- **Commitlint:** Enfuerza conventional commits (`feat:`, `fix:`, `chore:`, etc.)

---

## Historial de versiones de este documento

| Versión | Fecha | Autor | Cambios |
|---------|-------|-------|---------|
| 0.1 | 2024-11-20 | Matías Biem | Plantilla base |
| 1.0 | 2024-11-20 | Matías Biem | Changelog Solar Monitoring v1.0 con documentación inicial |