# Reglas del Proyecto / Project Rules

**Propósito:** Definir estándares y restricciones permanentes sobre cómo trabajar en desarrollo con agentes IA de forma general. Una rule es un contexto normativo ("qué estándares respetar siempre o al tocar ciertos archivos"), a diferencia de una skill que es un procedimiento bajo demanda.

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
- **Flujo habitual de commit + push:** inspeccionar antes (`git status --short`, `git branch --show-current`, `git diff --stat`, `git ls-files --others`), verificar con `npx tsc --noEmit` + `npm test` (vitest) en `apps/web` (si surge un bloqueante menor, corregirlo con el cambio mínimo), stagear el changeset de la rama con `git add -A` y pushear a la misma rama; al terminar, el árbol debe quedar limpio y la rama sincronizada con el remoto. Sin cambios pendientes no se crean commits vacíos: se informa y se verifica la sincronía. Detalle paso a paso en la skill `git-safe-feature` (`.agent/skills/git-safe-feature/SKILL.md`, catálogo en `docs/18-skills.md` §2.4).

---

## 4. Estándares de Código

- Formatoador: `pnpm format` (Prettier configurado en `.vscode/settings.json`).
- Linter: `pnpm lint` (ESLint + reglas propias).
  - Nota: hoy el script `lint` de `apps/web` está roto de origen (`--ext .ts,.tsx` incompatible con la config plana de ESLint); es deuda preexistente y no debe confundirse con un fallo del cambio en curso. Mientras tanto, la verificación por commit es `npx tsc --noEmit` + vitest (ver §3) y el `pnpm lint` se exige dentro del chequeo integral `monorepo-check` cuando esté reparado.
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

