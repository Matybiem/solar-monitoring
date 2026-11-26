---
name: monorepo-check
description: >-
  Ejecutar el pipeline de validación integral del monorepo Solar Monitoring (linter, comprobación de tipos TypeScript, build del dashboard web y verificación de compilación de firmware) antes de crear commits o pull requests.
---

# Skill: Validación Integral del Monorepo (Pre-Push)

## Propósito
Asegurar que ningún cambio introduzca errores de compilación, fallos de tipado o problemas de estilo en el código antes de hacer commit o push a ramas remotas.

---

## Verificación de Reglas Previas
Antes de ejecutar cualquier cambio, consultar [17-rules.md](../../docs/17-rules.md):
- Confirmar que NO se esté trabajando sobre la rama `main`.
- Si hay modificaciones a la base de datos o reglas de Firebase, verificar autorización del administrador.

---

## Procedimiento de Validación Paso a Paso

### 1. Estado de Git y Archivos Sensibles
Verificar que no existan credenciales o archivos no rastreados indebidamente:
```powershell
git status
# Verificar que wifi_secrets.h y .env permanezcan fuera del commit
```

### 2. Validación de Frontend Web y Tipado
Desde la raíz del repositorio:
```powershell
# Comprobar linter
pnpm lint

# Comprobación de tipos TypeScript
pnpm typecheck

# Compilar paquete web para verificar bundle
pnpm build
```

### 3. Validación de Compilación de Firmware
```powershell
cd apps/firmware
idf.py build
cd ../..
```

---

## Criterios de Aprobación
- `pnpm lint`: 0 errores.
- `pnpm typecheck`: 0 errores de tipo.
- `pnpm build`: Generación exitosa de artefactos en `apps/web/dist`.
- `idf.py build`: Binario `firmware.bin` generado correctamente.
