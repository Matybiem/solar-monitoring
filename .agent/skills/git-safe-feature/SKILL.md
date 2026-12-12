---
name: git-safe-feature
description: >-
  Ejecutar el ciclo completo de trabajo sobre una rama feature del monorepo Solar
  Monitoring: inspeccionar el árbol (rama, diff y archivos sin trackear), verificar
  con TypeScript y vitest, commitear con mensaje convencional en español y pushear a
  la misma rama dejando el árbol limpio y sincronizado con el remoto. Usar al
  iniciar una tarea o bugfix (nunca sobre main) y en cada commit + push.
---

# Skill: Trabajo Seguro sobre Rama `feature/*` (Commit + Push)

## Propósito
Asegurar que ningún cambio se commitee sobre `main`, que el changeset se inspeccione
y verifique antes de commitear, y que cada push deje la rama remota sincronizada y
el árbol de trabajo limpio.

---

## Verificación de Reglas Previas
Antes de ejecutar cualquier cambio, consultar [17-rules.md](../../docs/17-rules.md):
- Nunca trabajar sobre `main` (ni tocar `release/*`): siempre una rama `feature/*`.
- Nunca commitear secrets ni credenciales WiFi (`wifi_secrets.h` y `.env` quedan fuera).
- Si hay modificaciones a la base de datos o reglas de Firebase, verificar autorización del administrador.

---

## Procedimiento Paso a Paso

### 0. Rama de trabajo
```powershell
git branch --show-current
# Si estás en main, crear la rama de la tarea antes de modificar código:
git checkout -b feature/<nombre-kebab-case>
```

### 1. Inspección previa
Confirmar en qué rama se está, qué cambió y qué está sin trackear:
```powershell
git status --short
git branch --show-current
git diff --stat
git ls-files --others --exclude-standard
```
- La rama debe ser `feature/*` (nunca `main`).
- Revisar los archivos sin trackear: `wifi_secrets.h` y `.env` jamás entran al commit.

### 2. Verificación pre-commit
```powershell
cd apps/web
npx tsc --noEmit
npm test
```
Si aparece un bloqueante menor (ej. un import sin uso), corregirlo con el cambio
mínimo y repetir la verificación antes de commitear.

### 3. Si no hay nada pendiente
No crear commits vacíos: informar que no hay cambios y verificar que la rama esté
sincronizada con `origin` (paso 7).

### 4. Mensaje del commit
Leer el diff final y `docs/09-changelog.md`, y redactar el asunto en español con
prefijo convencional (`feat:`, `fix:`, `docs:`, `style:`, `refactor:`, `perf:`,
`test:`), casi siempre sin ámbito; tiempo presente y máximo 72 caracteres
(ver §3 de [17-rules.md](../../docs/17-rules.md)).

### 5. Stage y commit
```powershell
git add -A
git commit -m "feat: descripción breve en español"
```
`git add -A` incluye todo el changeset inspeccionado de la rama (al inicio del
proyecto se usaban archivos puntuales; hoy se commitea el changeset completo).

### 6. Push
```powershell
git push origin <rama-actual>
# Rama nueva:
git checkout -b feature/<nombre-kebab-case>
git push -u origin feature/<nombre-kebab-case>
```

### 7. Post-check
```powershell
git status --short --branch
```
- Árbol de trabajo limpio (sin archivos modificados ni sin trackear).
- La rama figura sincronizada con `origin` (sin commits `ahead`).

---

## Relación con `monorepo-check`
Esta skill es el flujo ligero **por commit** (inspección + `tsc` + vitest + push).
La validación integral de `.agent/skills/monorepo-check/SKILL.md` (`pnpm lint`,
`pnpm typecheck`, `pnpm build` y `idf.py build`, 0 errores) se ejecuta antes de
abrir un PR o cerrar una rama, no en cada commit.

---

## Manejo de Fallos Comunes
- **`pnpm lint` no ejecuta:** el script de `apps/web` (`eslint src --ext .ts,.tsx`)
  es incompatible con la config plana de ESLint; es una deuda preexistente ajena al
  cambio. No bloquea el commit si `tsc --noEmit` y vitest pasan; registrarlo y
  repararlo en una tarea aparte.
- **Test en rojo ajeno al cambio:** aplicar solo la corrección mínima necesaria
  para dejar la suite en verde; si el fallo es mayor, parar y reportar antes de
  commitear.
- **Quedaste en `main`:** no commitear ahí. Crear `feature/<nombre>` y mover el
  trabajo con `git checkout -b` (los cambios sin commitear viajan con la rama).
- **Árbol sucio tras el push:** revisar `git status --short`; si quedó algún
  archivo del changeset sin stagear, repetir los pasos 5 a 7.

---

## Criterios de Aprobación
- Rama `feature/*` confirmada antes de modificar código (nunca `main`).
- `npx tsc --noEmit`: 0 errores. `npm test` (vitest): suite en verde.
- Sin commits vacíos y sin secrets (`wifi_secrets.h`, `.env`) en el changeset.
- Post-check: árbol limpio y rama sincronizada con `origin` tras el push.
