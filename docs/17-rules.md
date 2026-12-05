# Reglas del Proyecto / Project Rules

**Propósito:** Definir estándares y restricciones permanentes sobre cómo trabajar en este proyecto Solar Monitoring. Una rule es un contexto normativo ("qué estándares respetar siempre o al tocar ciertos archivos"), a diferencia de una skill que es un procedimiento bajo demanda.

---

## 1. Rama de Trabajo (Branch)

**Nunca trabajes directamente sobre `main`.**

- Siempre verifica en qué rama te encuentras antes de iniciar cualquier cambio:
  ```bash
  git branch --show-current
  ```
- Si estás en `main`, cambia a una rama feature antes de modificar código:
  ```bash
  git checkout -b feature/<nombre-correlativo>
  ```
- Las ramas `main` y `release/*` son de solo lectura para desarrolladores ordinarios. Cualquier cambio debe realizarse a través de PRs contra `main` con aprobación correspondiente.

**Antes de cambiar de rama:**
- Preguntar con permiso del administrador (obligatorio que lo haga el administrador) o confirmar dos veces en ventana emergente.
- Verificar que no haya cambios sin commit (`git status`, `git stash` si es necesario).

---

## 2. Modificaciones a la Base de Datos (Firebase Realtime DB)

**Siempre pedir permiso antes de modificar la estructura de la Firebase Realtime Database.**

- **Qué está permitido:** Agregar campos nuevos (opcionales) o campos de solo lectura.
- **Qué requiere permiso administrativo:** Renombrar campos, mover rutas principales, cambiar tipos de datos, modificar reglas de seguridad.
- **Procedimiento:** Esperar confirmación explícita del administrador (el usuario dueño del proyecto) antes de ejecutar `firebase deploy --only firestore:rules` o editar `infra/firebase/firestore.rules` directamente.

**Antes de modificar la base de datos:**
- Preguntar con permiso del administrador (obligatorio que lo haga el administrador) o confirmar dos veces en ventana emergente.
- Hacer backup del dato afectado (`firebase database:get /`) si es una modificación mayor.
- Documentar el cambio en `07-decisions-log.md` y `09-changelog.md`.

---

## 3. Convenios de Commits

- Mensajes en tiempo presente (`add telemetry send`, not `added`).
- Prefijo de tipo obligatorio: `feat:`, `fix:`, `docs:`, `style:`, `refactor:`, `perf:`, `test:`.
- Máximo 72 caracteres en la línea de asunto.
- Cuerpo opcional con motivación y cambio de comportamiento.

---

## 4. Estándares de Código

- Formatoador: `pnpm format` (Prettier configurado en `.vscode/settings.json`).
- Linter: `pnpm lint` (ESLint + reglas propias).
- Typecheck: `pnpm typecheck` (TypeScript strict mode).
- Nunca commitear secrets ni credenciales de WiFi (`wifi_secrets.h` está en `.gitignore`).

---

## 5. Flujo de Despliegue

- Los cambios a `main` déclencian GitHub Actions → CI → `firebase deploy` a `staging`.
- Los tags `vX.Y.Z` déclencian deploy a `production` tras aprobación manual en `GitHub Environment production`.
- Rollback: `git revert <commit>` + push → auto-deploy Firebase (< 2 min).

---

## 6. Convención de Nombrado de Ramas

Las ramas se nombran con el formato `tipo/<descripcion-en-kebab-case>`:

| Tipo | Uso | Ejemplo |
|------|-----|---------|
| `feature/` | Nueva funcionalidad | `feature/firmware-wifi`, `feature/firebase-dashboard` |
| `fix/` | Corrección de bug | `fix/telemetry-queue-overflow` |
| `docs/` | Documentación | `docs/deployment-runbook` |
| `refactor/` | Refactor sin cambios de comportamiento | `refactor/acquisition-init` |
| `perf/` | Mejoras de rendimiento | `perf/main-loop-delay` |
| `test/` | Agregar tests | `test/acquisition-unit` |
| `chore/` | Mantenimiento / build / CI | `chore/esp-idf-config` |

**Regla clave:** nunca trabajes directamente sobre `main`. Crea siempre una rama `feature/` (o el tipo correspondiente) antes de modificar código.

---

## 7. Evaluación de Contexto y Rama de Trabajo

**Objetivo:** Asegurar que cualquier tarea o prompt se ejecute sobre la rama correcta, evitando mezcla de contextos no relacionados y pérdida de cambios.

### Procedimiento obligatorio antes de iniciar cualquier cambio de código

1. **Evaluar el prompt:**
   - Leer el prompt completo y determinar a qué tema/contexto hace referencia (ej. "refactor de clases semánticas", "filtro de signo en solar_power", "firmware INA219", etc.).
   - Si el prompt es ambiguo, preguntar al usuario para clarificar el contexto antes de proceder.

2. **Revisar la rama actual:**
   ```bash
   git branch --show-current
   ```

3. **Comparar contexto del prompt vs. contexto de la rama:**
   - **Si el contexto coincide** (la rama actual ya trabaja el mismo tema):
     - Continuar trabajando en la rama actual.
     - Verificar que no haya cambios sin commit antes de continuar (`git status`).

   - **Si el contexto NO coincide** (la rama actual es de otro tema):
     - **Buscar si existe otra rama que trabaje la tarea:**
       ```bash
       git branch -a
       ```
     - **Si existe una rama para la tarea:**
       1. Verificar que los cambios de la rama actual estén guardados y committeados:
          ```bash
          git status
          git add .
          git commit -m "<prefijo>: <descripción>"
          ```
       2. Preguntar al usuario si desea hacer merge con `main` para incluir los cambios realizados en la rama actual.
          - Si el usuario acepta: ejecutar el flujo de merge (PR o merge local según convención).
          - Si el usuario rechaza: dejar la rama actual sin merge (los cambios quedan guardados en su rama).
       3. Cambiarse a la rama correspondiente:
          ```bash
          git checkout <rama-para-la-tarea>
          ```
       4. Continuar con la tarea en la rama correcta.

     - **Si NO existe una rama para la tarea:**
       1. Crear una rama nueva con nombre descriptivo y buenas prácticas (ver sección 6):
          ```bash
          git checkout -b <tipo>/<descripcion-en-kebab-case>
          ```
       2. Continuar con la tarea en la nueva rama.

### Ejemplo práctico

| Situación | Acción |
|-----------|--------|
| Prompt: "corrige el signo de solar_power en el dashboard" | Rama actual: `feature/firmware-wifi` → contexto coincide (dashboard + solar) → continuar |
| Prompt: "agrega tests unitarios para acquisition" | Rama actual: `feature/firmware-wifi` → contexto NO coincide (tests vs firmware) → buscar rama `test/acquisition-unit` → si existe, confirmar merge con main y cambiarse; si no, crear `test/acquisition-unit` |

### Nota importante

- Esta regla aplica **siempre** que se inicie una tarea nueva o se cambie de tema durante la sesión.
- No proceder a modificar código sin antes completar esta evaluación.
- Si hay duda sobre si el contexto coincide o no, preguntar al usuario.

---

### Estado actual de la rama

- **Rama activa:** `feature/firmware-wifi`
- **Último commit:** `970e3fd` — `feat: add INA219 CONFIG register write + error propagation; update docs with 12V wiring diagrams and GND correction`
- **Push:** `origin/feature/firmware-wifi` (trackeando)
- **PR abierto en:** https://github.com/Matybiem/solar-monitoring/pull/new/feature/firmware-wifi
- **Cambios sin commit:** 12 archivos modificados (refactor de clases semánticas + corrección de signo solar_power)

### Consulta antes de proceder

Cualquier operación que involucre los puntos **1** o **2** de esta regla requiere confirmación del administrador (el usuario dueño del proyecto). No proceder sin respuesta afirmativa explícita.

---

## 8. Comportamiento de Gráficas Recharts (Scroll Horizontal y Preserve Domain)

**Objetivo:** Garantizar que las gráficas de historial (SolarChart, BatteryChart) no salten el scroll ni parpadeen al actualizar con nuevos datos.

### Reglas obligatorias al trabajar con Recharts en este proyecto:

1. **Scroll horizontal en el eje X:** El `LineChart` se renderiza dentro de un contenedor con `overflow-x: auto` y `width` fijo (p. ej., `width={800}`). El eje X funciona como desplazable con scrollbar horizontal.

2. **No saltar el scroll al actualizar:** El `XAxis` se declara con `type="number"` y `dataKey="timestamp"`, y se usa `preserveDomain="show"` para mantener el dominio visible al recibir nuevos datos. El scroll del usuario no se reinicia al actualizar el gráfico.

3. **Eliminar el flicker (parpadeo):** Los datos de historial se guardan en memoria local (`useState`) dentro del componente de la gráfica. El `data` se actualiza solo cuando llegan nuevos datos del hook, sin desmontar el gráfico, evitando estados intermedios "Cargando..." o pantallas en blanco entre actualizaciones.

4. **RefetchInterval sincronizado con endMs dinámico:** El `endMs` de la ventana de consulta se actualiza periódicamente (cada 30s) para que la ventana de búsqueda siempre llegue hasta "ahora", y el `queryKey` de React Query no cambie innecesariamente entre polls.