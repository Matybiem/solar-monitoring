# Architecture Decision Records (ADR) / Registro de Decisiones de Arquitectura

**Estado:** v1.0 — Solar Monitoring

---

## Propósito del documento

Registra **decisiones arquitectónicas significativas** con su contexto, alternativas y consecuencias. Permite trazabilidad y onboarding futuro. Formato basado en Michael Nygard / Thoughtworks.

---

## Formato estándar por ADR

### ADR-[XXX]: [Título corto de la decisión]

**Fecha:** YYYY-MM-DD
**Estado:** `[Proposed / Accepted / Superseded / Deprecated]`
**Decisores:** `[Nombres / roles]`
**Contexto técnico:** `[Link a issue, PR, discusión]`

---

#### Contexto y problema
> ¿Qué fuerza a tomar esta decisión? Describir restricciones, requisitos, dolores actuales.

#### Alternativas consideradas
| Opción | Pros | Contras | Veredicto |
|--------|------|---------|-----------|
| `[Opción A]` | `[Pros]` | `[Contras]` | `[Descartada / Elegida]` |
| `[Opción B]` | `[Pros]` | `[Contras]` | `[Elegida]` |

#### Decisión
> Declaración clara: **"Elegimos [Opción B] porque..."**

#### Consecuencias

**Positivas:**
- `[Beneficio 1]`
- `[Beneficio 2]`

**Negativas / Riesgos:**
- `[Coste / complejidad añadida]`
- `[Mitigación planeada]`

**Neutrales / Seguimiento:**
- `[Métrica a vigilar]`

#### Plan de implementación / Migración
- `[Paso 1]`
- `[Paso 2]`

#### Referencias
- `[Link a doc, RFC, benchmark, PoC]`

---

## Índice de ADRs del proyecto

| ID | Título | Estado | Fecha | Superseded by |
|----|--------|--------|-------|---------------|
| ADR-001 | Arquitectura Modular por Capas (Firmware + Frontend) | Accepted | 2024-11-20 | — |
| ADR-002 | Firebase Realtime Database como Backend MVP | Accepted | 2024-11-20 | — |
| ADR-003 | Sincronización Tiempo Real vía Firebase Listeners | Accepted | 2024-11-20 | — |
| ADR-004 | Deep Sleep Duty-Cycling (30s activo / 5min sleep) | Accepted | 2024-11-20 | — |
| ADR-005 | Fluent Design System (Microsoft 365 style) para UI | Accepted | 2024-11-20 | — |
| ADR-006 | Grid Responsive 12-col: Desktop 12, Tablet 8, Mobile 4 | Accepted | 2024-11-20 | — |
| ADR-007 | Estructura Datos Firebase: Plana por deviceId + timestamp | Accepted | 2024-11-20 | — |
| ADR-008 | Seguridad MVP: Auth Anónimo + Reglas Write-Restringidas | Accepted | 2024-11-20 | — |
| ADR-009 | Testing Trophy: Unit (Vitest/Unity) → Integration (Emulator) → E2E (Playwright) | Accepted | 2024-11-20 | — |
| ADR-010 | Monorepo Turborepo: apps/web, apps/firmware, packages/* | Accepted | 2024-11-20 | — |
| ADR-011 | SoC Estimation: Hybrid OCV + Coulomb Counting | Proposed | 2024-11-20 | — |
| ADR-012 | Weather API: OpenWeatherMap One Call 3.0 (cache 10min) | Accepted | 2024-11-20 | — |
| ADR-013 | OTA Futuro: Firebase Storage + HTTPS + ECDSA Signature | Proposed | 2024-11-20 | — |
| ADR-014 | Provisioning Device: BLE (v2) / Serial CLI (MVP) | Proposed | 2024-11-20 | — |
| ADR-015 | Recharts — Scroll Horizontal, Dominio del Eje X y Cache Local | Accepted | 2026-12-05 | — |
| ADR-016 | Caché Deslizante (IndexedDB + Delta) y Downsampling Min-Max para Gráficas 24h | Accepted | 2026-12-08 | — |

---

## ADRs Detallados

### ADR-001: Arquitectura Modular por Capas

**Fecha:** 2024-11-20
**Estado:** Accepted
**Decisores:** Matías Biem (Tech Lead)

#### Contexto y problema
El proyecto combina firmware embebido (ESP32-C3) y frontend web (React). Necesitamos una arquitectura que permita:
- Desarrollo y testing independiente de cada capa
- Reutilización de código (drivers, services, utils)
- Onboarding fácil para nuevos contribuidores
- Escalabilidad para añadir sensores/features sin rediseño

#### Alternativas consideradas
| Opción | Pros | Contras | Veredicto |
|--------|------|---------|-----------|
| **Monolito único (todo en main.c / App.tsx)** | Simple inicio | Acoplamiento alto, testing difícil, no escala | Descartada |
| **Microservicios (backend propio + firmware + frontend)** | Desacoplamiento total | Overhead operacional, coste, complejidad MVP | Descartada |
| **Modular por capas (Firmware: App/Services/Drivers/HAL/RTOS; Frontend: Feature-based)** | Separación responsabilidades, testing aislado, reutilizable, estándar industria | Requiere disciplina en boundaries | **Elegida** |

#### Decisión
**Elegimos arquitectura modular por capas** para ambos lados:
- **Firmware:** `app/` → `services/` → `drivers/` → `hal/` → `rtos/`. Cada capa solo conoce la inferior.
- **Frontend:** `features/{domain}/{components,hooks,api}` + `shared/{ui,hooks,utils,types}`. Features no se importan entre sí.
- **Monorepo:** Turborepo con `apps/web`, `apps/firmware`, `packages/*` compartidos.

#### Consecuencias
**Positivas:**
- Tests unitarios rápidos mockeando solo la capa inferior
- Nuevo sensor = nuevo driver + service, sin tocar app/core
- Feature flags por feature frontend (lazy loading)
- Paralelización trabajo: firmware/frontend independientes

**Negativas / Riesgos:**
- Overhead inicial configuración (CMake components, Turborepo, shared packages)
- Requiere code review estricto para evitar violaciones de capas
- Build system más complejo

**Mitigación:**
- ESLint rules: `no-restricted-imports` entre features
- CMake: `PRIVATE`/`PUBLIC` deps en components
- CI: `depcheck` / `madge` para detectar ciclos

---

### ADR-002: Firebase Realtime Database como Backend MVP

**Fecha:** 2024-11-20
**Estado:** Accepted
**Decisores:** Matías Biem

#### Contexto y problema
Necesitamos persistir telemetría (2880 pts/día) y servirla en tiempo real a dashboard. Requisitos: cero coste, tiempo real nativo, auth simple, hosting incluido.

#### Alternativas consideradas
| Opción | Pros | Contras | Veredicto |
|--------|------|---------|-----------|
| **Firebase Realtime DB (Spark Plan)** | Gratis, realtime nativo (WebSocket), auth anónimo, hosting gratis, reglas seguridad, SDK multi-plataforma | Límite 1GB/10GB, NoSQL, vendor lock-in, queries limitadas | **Elegida** |
| Firebase Firestore | Queries más potentes, escalabilidad | Coste en reads/writes, no realtime tan eficiente para alta frecuencia | Descartada |
| Supabase (PostgreSQL) | SQL, realtime, gratis generoso | Self-hosted complejo, menos maduro para IoT embebido | Descartada |
| Backend propio (FastAPI + PostgreSQL + TimescaleDB) | Control total, SQL, Timescale nativo | Infraestructura, coste, mantenimiento, auth, hosting | Descartada (v2) |
| MQTT + Broker propio (Mosquitto/VEMQ) | Estándar IoT, ligero | Requiere broker, persistencia, auth, frontend bridge | Descartada |

#### Decisión
**Elegimos Firebase Realtime Database (plan Spark gratuito)** para MVP. Migración a backend propio + TimescaleDB en v2 si escala.

#### Consecuencias
**Positivas:**
- Cero coste operativo MVP
- Realtime nativo sin código extra (WebSocket automático)
- Offline support en SDKs
- Hosting incluido para dashboard
- Reglas seguridad declarativas

**Negativas / Riesgos:**
- Límite 1GB storage / 10GB download/mes → retención 30d + agregados diarios
- Queries limitadas (orderByKey, limitToFirst/Last) → estructura datos optimizada
- Vendor lock-in → abstraer en `communication/firebase_client.c` y `features/*/api/`

**Mitigación:**
- Cloud Function diaria: agregados + limpieza > 30d
- `schema_version` en payload para migración futura
- Interfaces `TelemetryRepository` en frontend para swap backend

---

### ADR-003: Sincronización Tiempo Real vía Firebase Listeners

**Fecha:** 2024-11-20
**Estado:** Accepted

#### Decisión
**Frontend usa `onValue()` listeners de Firebase SDK** para tiempo real. Device escribe a `/telemetry/{deviceId}/latest` + `/telemetry/{deviceId}/{timestamp}`. Frontend suscribe a `latest` para live indicator y usa queries históricas para gráficas.

---

### ADR-004: Deep Sleep Duty-Cycling (30s activo / 5min sleep)

**Fecha:** 2024-11-20
**Estado:** Accepted

#### Decisión
**ESP32-C3 usa Deep Sleep (10-20µA) por 5 minutos entre ciclos de medición de 30 segundos.** Configurable vía NVS. Si batería < 3.2V → extiende sleep. Si < 3.0V → hibernación.

---

### ADR-005: Fluent Design System (Microsoft 365 style) para UI

**Fecha:** 2024-11-20
**Estado:** Accepted

#### Decisión
**Diseño visual basado en Fluent Design System (Microsoft 365):** luz, profundidad, movimiento, material, escala. Tokens definidos en `packages/design-tokens` → Style Dictionary → CSS vars + TS + JSON. Componentes en `packages/ui` con Storybook.

**No es copia pixel-perfect**, sino adopción de principios y lenguaje visual: acrylics/backgrounds, elevation/shadows, rounded corners, motion easing, iconografía similar, tipografía variable (Inter).

---

### ADR-006: Grid Responsive 12-col: Desktop 12, Tablet 8, Mobile 4

**Fecha:** 2024-11-20
**Estado:** Accepted

#### Decisión
**Sistema de grid 12 columnas basado en Fluent:**
- **Desktop (≥1024px): 12 columnas** — Layout completo, sidebar + contenido principal
- **Tablet (768-1023px): 8 columnas** — Sidebar colapsable, contenido adaptado
- **Mobile (<768px): 4 columnas** — Stack vertical, navegación bottom/drawer

**Breakpoints:** `bp.sm: 640px`, `bp.md: 768px`, `bp.lg: 1024px`, `bp.xl: 1280px`, `bp.2xl: 1536px`.
**Destacado en README y Project Context** como decisión clave de UX.

---

### ADR-007: Estructura Datos Firebase: Plana por deviceId + timestamp

**Fecha:** 2024-11-20
**Estado:** Accepted

#### Decisión
```
/telemetry/{deviceId}/{timestamp}  (timestamp = key = epoch ms)
/telemetry/{deviceId}/latest       (último registro para live)
/devices/{deviceId}                (metadatos dispositivo)
```
Optimizado para `orderByKey()` + `startAt()/endAt()` + `limitToFirst(1000)`.

---

### ADR-008: Seguridad MVP: Auth Anónimo + Reglas Write-Restringidas

**Fecha:** 2024-11-20
**Estado:** Accepted

#### Decisión
- **Device:** Anonymous Auth + Custom Token (`uid = deviceId`, claims `{deviceId}`)
- **Frontend:** Anonymous Auth (`signInAnonymously()`)
- **Rules:** Lectura pública en telemetría, escritura solo `auth.uid == deviceId`. Admin via `auth.token.admin`.

---

### ADR-009: Testing Trophy

**Fecha:** 2024-11-20
**Estado:** Accepted

#### Decisión
- **Unit:** Vitest (frontend) / Unity (firmware) — >80% lógica pura
- **Integration:** Firebase Emulator + Vitest (frontend) / Unity en target (firmware)
- **Contract:** Zod schemas + TypeScript types (compile-time)
- **E2E:** Playwright (5-15 critical journeys)
- **Non-functional:** k6 load, Lighthouse CI, CodeQL SAST

---

### ADR-010: Monorepo Turborepo

**Fecha:** 2024-11-20
**Estado:** Accepted

#### Decisión
```
apps/
  web/          # React + Vite + TypeScript
  firmware/     # ESP-IDF (CMake components)
packages/
  design-tokens/   # Fluent tokens → Style Dictionary
  ui/              # Component library (Storybook)
  eslint-config/
  tsconfig/
  firebase-types/  # Types generados
```

---

### ADR-011: SoC Estimation: Hybrid OCV + Coulomb Counting

**Fecha:** 2024-11-20
**Estado:** Proposed

#### Contexto
Batería 18650 2P (5200mAh). Necesitamos estimar SoC sin fuel gauge HW.

#### Alternativas
| Método | Precisión | Complejidad | Veredicto |
|--------|-----------|-------------|-----------|
| Solo OCV (voltaje reposo) | ±15% (solo en reposo) | Baja | Insuficiente |
| Solo Coulomb Counting | Deriva temporal, necesita calibración | Media | Insuficiente solo |
| **Híbrido OCV + Coulomb Counting** | ±10% con calibración | Media-Alta | **Propuesta** |
| Fuel Gauge HW (MAX17048) | ±1-2% | HW extra, coste | v2 |

#### Decisión (Pendiente validación)
Implementar híbrido: OCV para reset inicial + Coulomb Counting para tracking continuo. Requiere calibración inicial (ciclo carga/descarga completo).

---

### ADR-012: Weather API: OpenWeatherMap One Call 3.0

**Fecha:** 2024-11-20
**Estado:** Superseded by ADR-017

#### Decisión
OpenWeatherMap One Call API 3.0 (gratis 1000 calls/día). Cache 10min en Firebase `/weather_cache/{lat,lon}` + React Query. Fallback graceful.

---

### ADR-013: OTA Futuro: Firebase Storage + HTTPS + ECDSA

**Fecha:** 2024-11-20
**Estado:** Proposed

#### Decisión
v2: Firmware binario en Firebase Storage (privado, signed URL). Device descarga streaming → verifica firma ECDSA P-256 + SHA256 → escribe partición `ota_0` → bootloader mark pending → health check → confirm/rollback.

---

### ADR-014: Provisioning Device: BLE (v2) / Serial CLI (MVP)

**Fecha:** 2024-11-20
**Estado:** Proposed

#### Decisión
MVP: Credenciales Wi-Fi + Firebase config via Serial CLI (UART) en desarrollo. v2: Bluetooth LE provisioning app móvil (ESP32-C3 tiene BLE 5).

---

### ADR-015: Recharts — Scroll Horizontal, Dominio del Eje X y Cache Local

**Fecha:** 2026-12-05
**Estado:** Accepted
**Decisores:** Matías Biem (Tech Lead)

#### Contexto y problema
Las gráficas de historial (potencia solar, SoC batería) usan Recharts `LineChart`. Al recibir nuevos datos cada 30 s:
- El gráfico saltaba al inicio (scroll reseteado) al actualizar `data` prop.
- Había parpadeo (flicker) porque el componente se desmontaba/montaba o el `data` se reemplazaba completamente entre polls.
- No había scroll horizontal para ver ventanas de tiempo amplias.
- Con `XAxis type="number"` sin `domain`, Recharts usa por defecto `[0, 'auto']`; como los `timestamp` son epocha en segundos (~1.7e9), todos los puntos quedaban aplastados en el extremo derecho del eje.

#### Alternativas consideradas
| Opción | Pros | Contras | Veredicto |
|--------|------|---------|-----------|
| Eje Y fijo (chart separado) + área X desplazable (`display:flex`, chart de Y fijo ~60px, área con `overflow-x:auto`) | El Y no se desplaza al hacer scroll; solo el eje X se mueve | Doble render de datos/escalas; requiere alineación vertical manual | **Elegida** |
| `XAxis preserveDomain="show"` + `width` fijo | Dominio persistente | No existe en los tipos de Recharts 2.15.x | Descartada |
| Ancho dinámico según cantidad de datos | Se adapta al volumen de datos | Empuja el layout de la página en lugar de scrollear el gráfico | Descartada |
| `pan/zoom` de Recharts (`<PanZoom />`) | Zoom interactivo | Complejidad extra, no resuelve scroll automático | Descartada |
| `ResponsiveContainer` + `dataKey` timestamp sin `domain` | Responsive | Aplasta datos a la derecha (dominio desde 0) | Descartada |
| Web Workers para datos | Offload main thread | Overkill para <1000 puntos | Descartada |

#### Decisión
**Elegimos contenedor `overflow-x: auto` + gráfico desplazable de ancho fijo (`LINE_CHART_WIDTH = 1200`) + `XAxis type="number" dataKey="timestamp" domain={['dataMin', 'dataMax']}` + cache local en `useState` + **ejes Y fijos en chart separados** (SolarChart: Y fijo a la izquierda; BatteryChart: Y izquierda y derecha fijas) porque:
- El contenedor toma el ancho de la columna (2/3 de pantalla) y el gráfico, al ser más ancho (1200px), produce el scrollbar horizontal **dentro de la tarjeta**, sin mover el layout de la página ni romper la proporción de las columnas (2fr / 1fr).
- Los ejes Y fijos (chart separado, sin `XAxis`) se alinean con el área de trazado del gráfico desplazable mediante `CHART_HEIGHT` igual y `margin.bottom = X_AXIS_HEIGHT` en los charts de eje fijo; así las marcas del Y quedan alineadas con la cuadrícula mientras solo el eje X se desplaza.
- `domain={['dataMin', 'dataMax']}` fija el dominio X al rango real de los datos, evitando el aplastamiento contra el extremo derecho.
- Guardar `data` en `useState` en el componente de gráfica y actualizarlo solo cuando llegan nuevos puntos (sin desmontar) elimina el flicker entre polls.
- El `endMs` de la query se actualiza dinámicamente cada 30 s para que la ventana siempre llegue a "ahora", y el `queryKey` no cambia innecesariamente.

#### Consecuencias

**Positivas:**
- Scroll horizontal dentro de la tarjeta: el usuario puede inspeccionar histórico sin cambiar la disposición de la página.
- El eje Y permanece visible siempre al hacer scroll; solo el eje X y el área de trazado se mueven.
- Sin parpadeo: transiciones suaves al llegar nuevos datos.
- Datos correctamente distribuidos en el eje X (dominio `[dataMin, dataMax]`).
- Arquitectura simple: sin librerías extra, solo Recharts + React state.

**Negativas / Riesgos:**
- Doble render de los datos en los charts de eje Y (se usa una `<Line>` transparente con el mismo `dataKey` para que el dominio coincida).
- Ancho fijo en px (`1200`) puede no ser mayor que la columna en pantallas muy anchas; mitigar ajustando el valor o usando breakpoints.
- Si los datos crecen indefinidamente, memoria; mitigar recorte a ventana (p. ej., últimas 24 h / 2880 puntos @ 30 s).

**Neutrales / Seguimiento:**
- Verificar rendimiento con 24 h de datos (2880 puntos × 2 series).
- Añadir test visual Cypress/Playwright para regression de scroll/flicker.

#### Plan de implementación / Migración
1. En `SolarChart.tsx`: layout `display: flex`; chart fijo (width ~60px) con `YAxis dataKey="solar_power"` + `<Line>` transparente; área central con `LineChart width={LINE_CHART_WIDTH}` (1200), `XAxis` con `type="number"`, `dataKey="timestamp"`, `domain={['dataMin','dataMax']}` y `YAxis hide`. Alineación: `CHART_HEIGHT`, `MARGIN_TOP=20`, `X_AXIS_HEIGHT=30`; charts de eje Y usan `margin.bottom = X_AXIS_HEIGHT`.
2. `data` proviene de `useState` local; hook `useHistoricalData` devuelve array completo, el componente hace merge con dedupe por timestamp.
3. En `BatteryChart.tsx`: layout `display: flex` con tres bloques — Y izquierdo fijo (`dataKey="battery_voltage"`), área central desplazable (dos `YAxis hide` + dos líneas con `yAxisId="left"` y `"right"`), Y derecho fijo (`dataKey="battery_current_mA"`).
4. `useHistoricalData` mantiene `endMs` dinámico (`Date.now()`) y `refetchInterval: 30000`; `queryKey` incluye solo `deviceId` y `startMs` (no `endMs`).
5. Migrar `BatteryChart.tsx` igual.
6. Tests: typecheck, lint, visual check en desktop (≥1024px) y tablet (768-1023px).

---

### ADR-016: Caché Deslizante (Memoria + IndexedDB) con Fetch Incremental y Downsampling Min-Max

**Fecha:** 2026-12-08
**Estado:** Accepted
**Decisores:** Matías Biem (Tech Lead)

#### Contexto y problema
El firmware ESP32-C3 envía telemetría cada ~1 s (`measurement_interval_sec = 1` en `apps/firmware/main/main.c`), generando hasta **86 400 puntos en 24 h**:
1. Con `limit = 2880` (`limitToLast(2880)`), Firebase devolvía solo los últimos ~80 minutos en lugar de las últimas 24 h.
2. Subir `limit = 86400` resuelve la cobertura de 24 h, pero expone dos cuellos de botella:
   - **Red / Firebase:** re-descargar hasta 86 400 registros cada 30 s (`refetchInterval`) y en cada recarga (F5) satura ancho de banda y cuota Spark (10 GB/mes).
   - **Renderizado SVG en Recharts:** pasar ~86 400 nodos a `<LineChart>`, re-ordenar/fusionar en `useState` por gráfica y mantener animaciones activas vuelve lento el navegador (y congela la pestaña con `Puntos: ON`).

#### Alternativas consideradas
| Opción | Pros | Contras | Veredicto |
|--------|------|---------|-----------|
| **Recharts + caché L1/L2 (IndexedDB por buckets horarios) + fetch delta + `downsampleMinMax` (`MAX_CHART_POINTS = 2500`)** | 100% React/TypeScript, conserva ADR-015, guarda resolución 1 s en IndexedDB, preserva picos solares y escala a rangos multi-día en `/historical` | No dibuja los 86 400 vértices crudos a la vez sin zoom | **Elegida** |
| Migrar a `uPlot` (Canvas) | Renderiza 100k+ puntos a 60 fps con zoom continuo | API imperativa fuera de React, mayor fricción para estilos/tooltips Fluent, reemplaza ADR-015 | Descartada (v2 opcional) |
| Pre-agregación en servidor (Cloud Function) | Descarga inicial mínima | Requiere cambios en estructura DB / Cloud Functions | Diferida |

#### Decisión
**Elegimos mantener Recharts combinado con una arquitectura de dos capas:**
1. **Capa de datos — Caché deslizante e incremental (`telemetryCache.ts` + `fetchIncrementalHistoricalTelemetry`):**
   - **L1 (memoria)** + **L2 (IndexedDB `solar-monitoring-telemetry-cache`)** almacenada en **buckets horarios** (`${deviceId}:${hourEpoch}`), máximo ~25 registros en IDB para 24 h.
   - Carga inicial / caché obsoleta: descarga `[startSec, endSec]` una sola vez.
   - Polls cada 30 s y recargas F5: consulta a Firebase **únicamente el delta derecho** (`[latestSec + 1, endSec]`, o nada si `latestSec >= endSec`) y recorta el extremo izquierdo (`< startSec`) con búsqueda binaria `O(log N)` (`pruneWindow`), reescribiendo en IndexedDB solo los buckets horarios tocados y borrando los expirados.
2. **Capa de presentación — `downsampleMinMax` + memoización (`shared/lib/downsample.ts`, `SolarChart.tsx`, `BatteryChart.tsx`):**
   - Los datos crudos (1 s) permanecen en el caché L1/L2; antes de renderizar en Recharts se aplica `downsampleMinMax` a `MAX_CHART_POINTS = 2500`, preservando primer/último punto y mínimo/máximo de cada bucket (evita recortar picos rápidos en `solar_power`, `battery_voltage` y `battery_current`).
   - Cálculo memoizado (`useMemo`), eje X compartido (`buildChartTimeAxis`) e `isAnimationActive={false}` en las `<Line>`.

#### Consecuencias
**Positivas:**
- Cobertura completa de las últimas 24 h sin truncamiento.
- Consumo mínimo de Firebase en polls (solo ~20–30 puntos nuevos cada 30 s) y recargas rápidas desde IndexedDB.
- Render fluido (<2 500 puntos en SVG) preservando picos y valles reales, reutilizable en `/historical`.

**Negativas / Riesgos:**
- La primera visita absoluta sin caché en navegador sigue descargando la ventana inicial (hasta `86400` puntos).
- Si en el futuro se requiere zoom libre hasta 1 s sobre la gráfica principal, será necesario aplicar `downsampleMinMax` sobre el sub-rango visible o evaluar Canvas.

---

### ADR-017: Weather API: Open-Meteo (reemplaza ADR-012)

**Fecha:** 2026-12-09
**Estado:** Accepted
**Decisores:** Matías Biem (Tech Lead)

#### Contexto y problema
La página Clima necesita un gráfico de temperatura por hora de 00:00 a 23:59 (con horas pasadas, "Ahora", amanecer y puesta del sol). ADR-012 eligió OpenWeatherMap One Call 3.0, pero:
- One Call 3.0 está en retirada (OpenWeatherMap recomienda la v4 para integraciones nuevas).
- Su pronóstico por hora parte desde la hora actual: las horas ya pasadas de hoy requieren llamadas de histórico aparte.
- Requiere API key; en un frontend sin backend (Firebase Spark) quedaría expuesta en el navegador.

#### Alternativas consideradas
| Opción | Pros | Contras | Veredicto |
|--------|------|---------|-----------|
| **Open-Meteo** | Gratis (10 000 llamadas/día), sin API key, CORS habilitado, el día completo (00:00–23:00) en una sola llamada con `forecast_days=1`, amanecer/atardecer incluidos | Plan gratis solo para uso no comercial; atribución CC BY 4.0 obligatoria; sin SLA | **Elegida** |
| OpenWeatherMap One Call 3.0 / v4 | Uso comercial permitido (ODbL), 1 000 llamadas/día gratis | 3.0 en retirada; API key expuesta; horas pasadas por llamadas aparte | Descartada |
| WeatherAPI.com | Plan gratis amplio (100 000 llamadas/mes) | API key expuesta sin backend | Reserva (si el proyecto pasa a ser comercial) |
| MET Norway (Yr) | Gratis, sin key | Pronóstico desde la hora actual (sin horas pasadas), exige User-Agent/Origin | Descartada |
| Scraping de weather.com | — | Frágil y contrario a los términos del servicio | Descartada |

#### Decisión
Usar **Open-Meteo** (`https://api.open-meteo.com/v1/forecast`, °C, `timezone=auto`), aislado en un único archivo (`apps/web/src/features/weather/api/forecast.ts`) que entrega un modelo propio (`WeatherDay`). Cambiar de proveedor implica reescribir solo ese archivo.

#### Consecuencias
**Positivas:**
- Sin llaves ni backend; una llamada cubre las tarjetas de condiciones actuales y el gráfico del día.
- Los tiempos se manejan como "hora de pared" del lugar (`utc_offset_seconds`), por lo que el gráfico es correcto aunque el navegador esté en otra zona horaria.

**Negativas / Riesgos:**
- **Legal:** el plan gratis exige uso no comercial (proyecto personal / portafolio, sin suscripciones ni publicidad) y atribución CC BY 4.0 con enlace visible junto a los datos (incluida en la página Clima). Si el proyecto pasa a ser comercial, se debe contratar un plan de pago o cambiar de proveedor.
- Sin garantía de disponibilidad; la UI muestra un estado de error con botón "Reintentar".
- Este ADR reemplaza a ADR-012; la caché en Firebase `/weather_cache` y `WeatherCache` quedan sin uso mientras se use Open-Meteo directo desde el navegador (React Query: `staleTime` 15 min, refetch cada 30 min).

---

### ADR-018: Cielo ambiental animado y excepción a `prefers-reduced-motion`

**Fecha:** 2026-12-10
**Estado:** Accepted
**Decisores:** Matías Biem (Tech Lead)

#### Contexto y problema
Se quiere que el `content-panel` simule el cielo según la hora (con una burbuja flotante del clima) para dar identidad visual. El degradado debe cambiar lentamente y verse igual en todas las páginas, sin reiniciarse al navegar.

#### Alternativas consideradas
| Opción | Pros | Contras | Veredicto |
|--------|------|---------|-----------|
| Variables CSS registradas con `@property` + `transition`, actualizadas por un provider a nivel de app | Transición suave nativa, sin JS por frame, un solo estado compartido | Requiere navegadores con `@property` (Chrome 85+, Safari 16.4+, Firefox 128+) | **Elegida** |
| Dos capas con crossfade de opacidad | Compatible con navegadores antiguos | Doble repintado y más DOM | Descartada |
| Animar el gradiente con JS por frame | Control total | Costo de CPU/batería continuo | Descartada |

#### Decisión
Usar variables `@property` en `:root` (colores del cielo y tinta del texto) actualizadas por `SkyProvider` cada minuto, con la paleta calculada por `computeSky()` anclada al amanecer/atardecer reales. Las tarjetas se mantienen blancas; solo los títulos directos sobre el panel cambian de tinta según la luminancia del cielo.

**Excepción a `prefers-reduced-motion`:** por decisión del Tech Lead, la transición del cielo se anima aunque el sistema pida reducir movimiento (regla `:root { transition-duration: var(--sky-transition) !important }` dentro de la media query). El resto de animaciones del proyecto sigue respetando la preferencia.

#### Consecuencias
**Positivas:**
- Fondo coherente con la hora real y sin parpadeos al cambiar de página.
- Costo mínimo: un cambio de variables por minuto; la transición la resuelve el navegador.

**Negativas / Riesgos:**
- La excepción a `prefers-reduced-motion` se aparta de WCAG 2.1 AA 2.3.3 (nivel AAA) para usuarios sensibles al movimiento. Se mitiga porque el cambio es muy lento (cada minuto, 8 s de transición), de bajo contraste y sin desplazamiento de elementos. Si hubiera quejas, basta quitar la regla de `index.css` para volver al comportamiento estándar.
- Con una paleta oscura de noche, el contraste del texto depende de la tinta dinámica (`--sky-ink`); cualquier texto nuevo directo sobre el panel debe usarla.

## Plantilla rápida para nuevo ADR

```markdown
### ADR-XXX: [Título]

**Fecha:** YYYY-MM-DD
**Estado:** Proposed
**Decisores:** [Tech Lead, Arquitecto]

#### Contexto
[Describir el problema]

#### Alternativas
| Opción | Pros | Contras |
|--------|------|---------|
| A | | |
| B | | |

#### Decisión
[Elegimos X porque...]

#### Consecuencias
- Positivas: ...
- Negativas: ...
```

---

## Guía: ¿Cuándo crear un ADR?

Crear ADR cuando la decisión:
- [x] Afecta a múltiples equipos/módulos (firmware + frontend)
- [x] Es costosa de revertir (one-way door)
- [x] Define tecnología base (lenguaje, framework, DB, cloud)
- [x] Establece patrón transversal (auth, logging, error handling, caching)
- [x] Tiene impacto en seguridad, rendimiento o coste significativo
- [x] Resuelve un debate técnico prolongado

**No crear ADR para:**
- Decisiones triviales o reversibles (two-way doors)
- Detalles de implementación de bajo nivel
- Preferencias de estilo de código (usar linter/formatter config)

---

## Historial de este documento

| Versión | Fecha | Autor | Cambios |
|---------|-------|-------|---------|
| 0.1 | 2024-11-20 | Matías Biem | Plantilla base |
| 1.0 | 2024-11-20 | Matías Biem | ADRs 001-014 Solar Monitoring v1.0 |
| 1.1 | 2026-12-05 | Matías Biem | ADR-015: Recharts scroll horizontal + preserveDomain + cache local |
| 1.2 | 2026-12-08 | Matías Biem | ADR-016: Caché deslizante (IndexedDB + delta) y Downsampling Min-Max |