# Catálogo de Skills de IA y Automatizaciones / AI Skills Catalog

**Propósito:** Registrar y estandarizar las Skills operacionales (procedimientos ejecutables bajo demanda) de este proyecto Solar Monitoring, vinculadas al cumplimiento de las reglas normativas de [17-rules.md](./17-rules.md).

---

## 1. Concepto y Rol en el Proyecto

En este repositorio, el trabajo asistido por IA y automatizaciones se divide en dos niveles complementarios:

| Nivel | Documento / Ubicación | Naturaleza | Función en Solar Monitoring |
|-------|-----------------------|------------|-----------------------------|
| **Rules (Normas)** | [17-rules.md](./17-rules.md) | Permanente | Restricciones críticas: no trabajar en `main`, pedir permiso antes de alterar Firebase DB, estándares de commits. |
| **Skills (Procedimientos)** | `.agent/skills/*/SKILL.md` | Bajo demanda | Runbooks y recetas paso a paso para tareas complejas repetitivas (flashear firmware, validar monorepo, desplegar). |

---

## 2. Catálogo Oficial de Skills del Proyecto

A continuación se detallan las skills diseñadas específicamente para la pila tecnológica de este proyecto (ESP32-C3 / C / ESP-IDF + React / TypeScript / Vite + Firebase):

### 2.1 `esp32-flash-monitor` (Firmware & Hardware)
* **Ubicación:** `.agent/skills/esp32-flash-monitor/SKILL.md`
* **Cuándo se usa:** Al compilar, subir código a la placa ESP32-C3 o depurar lecturas de sensores por consola serial.
* **Problema que resuelve:** Automatiza la resolución del error común de Windows `PermissionError(13)` y reseteo cíclico del puerto COM guiando el modo download (**BOOT**).
* **Comandos clave:**
  ```powershell
  cd apps/firmware
  idf.py build
  # En caso de COM bloqueado: mantener pulsado BOOT -> conectar USB -> soltar BOOT
  idf.py -p COM5 flash
  idf.py -p COM5 monitor
  ```

### 2.2 `monorepo-check` (Calidad y Pre-push)
* **Ubicación:** `.agent/skills/monorepo-check/SKILL.md`
* **Cuándo se usa:** Antes de realizar commits o abrir Pull Requests a `feature/*`.
* **Problema que resuelve:** Verifica que todo el monorepo compile y cumpla calidad sin depender de que GitHub Actions falle minutos después.
* **Comandos clave:**
  ```powershell
  pnpm lint
  pnpm typecheck
  pnpm build
  # Validación de firmware
  cd apps/firmware && idf.py build
  ```
* **Nota operativa:** el script `lint` de `apps/web` está roto de origen (`eslint src --ext .ts,.tsx` es incompatible con la config plana de ESLint), deuda preexistente ajena a los cambios. Por eso el flujo por commit de `git-safe-feature` (§2.4) verifica con `tsc --noEmit` + vitest, y este chequeo integral se completa cuando el script de lint esté reparado.

### 2.3 `firebase-deploy-safe` (DevOps & Hosting)
* **Ubicación:** `.agent/skills/firebase-deploy-safe/SKILL.md`
* **Cuándo se usa:** Para desplegar actualizaciones del dashboard web o reglas de seguridad a Firebase.
* **Problema que resuelve:** Protege la base de datos verificando autorización previa del administrador (regla de oro de [17-rules.md](./17-rules.md)) y comprobando el build web antes de subir.
* **Comandos clave:**
  ```powershell
  pnpm --filter @solar/web build
  firebase deploy --only hosting
  # Solo con autorización administrativa expresa:
  firebase deploy --only database
  ```

### 2.4 `git-safe-feature` (Gobernanza Git)
* **Ubicación:** `.agent/skills/git-safe-feature/SKILL.md`
* **Cuándo se usa:** Al iniciar una nueva tarea, bugfix o refactor, y en cada commit + push de la rama de trabajo.
* **Problema que resuelve:** Previene el trabajo directo sobre la rama `main`, deja inspeccionado qué cambió antes de commitear y cierra el ciclo con push a la misma rama y verificación de árbol limpio/sincronizado.
* **Procedimiento habitual (commit + push):**
  1. **Inspección previa:** `git status --short`, `git branch --show-current`, `git diff --stat` y `git ls-files --others` — confirmar que la rama es `feature/*` (nunca `main`), qué cambió y qué está sin trackear (fuera del commit: `wifi_secrets.h`, `.env`).
  2. **Verificación:** `npx tsc --noEmit` + `npm test` (vitest) en `apps/web`. Si aparece un bloqueante menor (ej. un import sin uso), se corrige con el cambio mínimo antes de commitear.
  3. **Sin pendientes:** no se crean commits vacíos; se informa y se verifica que la rama esté sincronizada con `origin`.
  4. **Mensaje:** se lee el diff y `docs/09-changelog.md`; asunto en español con prefijo convencional (`feat:`, `fix:`, …), casi siempre sin ámbito (ver §3 de [17-rules.md](./17-rules.md)).
  5. **Stage y commit:** `git add -A` (todo el changeset de la rama) y `git commit -m "…"`.
  6. **Push:** `git push origin <rama-actual>`; para rama nueva, `git checkout -b feature/<nombre>` + `git push -u origin feature/<nombre>`.
  7. **Post-check:** `git status` limpio y rama sincronizada con el remoto (sin commits `ahead`).
* **Comandos clave:**
  ```bash
  git status --short
  git branch --show-current
  git checkout -b feature/<nombre-kebab-case>
  git add -A
  git commit -m "feat: agrega el cálculo de voltaje en vivo"
  git push origin feature/<nombre-kebab-case>
  ```
* **Relación con `monorepo-check`:** esta skill es el flujo ligero **por commit** (tipado + tests). `monorepo-check` (§2.2) es la validación integral (lint + typecheck + build web + firmware) para antes de abrir PR o cerrar una rama; su criterio de aprobación 0 errores se aplica en ese momento, no en cada commit.

---

## 3. Estructura Estándar de una Skill (`SKILL.md`)

Cada skill se almacena en su propio directorio dentro de `.agent/skills/<nombre-skill>/` y contiene un archivo `SKILL.md` con metadatos YAML legibles por agentes de IA:

```markdown
---
name: nombre-de-la-skill
description: >-
  Descripción en tercera persona indicando exactamente qué hace la skill
  y bajo qué condiciones el asistente o desarrollador debe activarla.
---

# Nombre de la Skill

## Contexto y Prerrequisitos
- Requisitos previos de hardware, variables de entorno o dependencias.

## Procedimiento Paso a Paso
1. Paso inicial.
2. Comando de ejecución.
3. Validación del resultado.

## Manejo de Fallos Comunes
- Diagnóstico y solución rápida si el procedimiento falla.
```

---

## 4. Cómo Invocar una Skill

1. **Vía Asistente de IA (Antigravity / Agentes):**
   - El agente detecta automáticamente la intención en tu mensaje (por ejemplo: *"ayúdame a flashear el ESP32"* o *"valida el monorepo antes de hacer push"*).
   - Al detectar la coincidencia con la descripción de la skill, carga el archivo `SKILL.md` correspondiente y sigue las instrucciones sin desviarse de los estándares del proyecto.

2. **Uso Manual:**
   - Puedes consultar directamente el archivo `SKILL.md` en `.agent/skills/` como una hoja de ruta (runbook) garantizada y actualizada para la tarea.

---

## Historial de versiones

| Versión | Fecha | Autor | Cambios |
|---------|-------|-------|---------|
| 0.1 | 2026-11-23 | Kilo (AI) | Documento inicial: ensayo teórico y diagnóstico. |
| 1.0 | 2026-11-23 | Matías Biem / Antigravity | Transformación a Catálogo Oficial de Skills Operacionales del proyecto Solar Monitoring y vinculación con reglas de gobernanza. |
| 1.1 | 2026-12-12 | Matías Biem / Kilo (AI) | `git-safe-feature` pasa de entrada de catálogo a skill materializada (`.agent/skills/git-safe-feature/SKILL.md`) con el procedimiento habitual de commit + push (inspección, `tsc` + vitest, mensaje en español sin ámbito, `git add -A`, push y post-check); nota del `lint` roto de origen en `monorepo-check`. |
