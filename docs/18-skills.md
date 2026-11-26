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
* **Cuándo se usa:** Al iniciar una nueva tarea, bugfix o refactor.
* **Problema que resuelve:** Previene el trabajo directo sobre la rama `main`, verifica ramas existentes y estructura commits bajo la convención `tipo(ámbito): descripción`.
* **Comandos clave:**
  ```bash
  git branch --show-current
  git checkout -b feature/<nombre-kebab-case>
  git commit -m "feat(telemetry): add live voltage calculation"
  ```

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
