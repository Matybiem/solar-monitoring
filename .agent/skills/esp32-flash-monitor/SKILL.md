---
name: esp32-flash-monitor
description: >-
  Compilar el firmware ESP32-C3 con ESP-IDF, resolver problemas de bloqueo de puerto COM (PermissionError 13), flashear la placa en modo download (BOOT) y abrir el monitor serial para inspeccionar telemetría y logs.
---

# Skill: Flasheo y Monitoreo Serial ESP32-C3

## Propósito
Guiar la compilación, carga segura de binarios y monitoreo de telemetría en la placa ESP32-C3 de Solar Monitoring, evitando los fallos comunes de desconexión USB y bloqueo de puerto COM en Windows.

---

## Prerrequisitos
1. Cable USB de datos conectado al puerto USB del ESP32-C3.
2. ESP-IDF instalado y variables de entorno cargadas en el terminal (`export.bat` o `export.ps1`).
3. Archivo `apps/firmware/wifi_secrets.h` configurado (nunca commitear credenciales).

---

## Procedimiento Paso a Paso

### 1. Compilación del Firmware
Desde el directorio del firmware:
```powershell
cd apps/firmware
idf.py build
```
*Si la compilación arroja errores de I2C o INA219, verificar que la tolerancia de sensores ausentes esté activa en `apps/firmware/components/acquisition/src/acquisition.c`.*

### 2. Flasheo con Modo Download (BOOT)
Si la placa entra en bucle de reinicio o pySerial arroja `PermissionError(13)`:
1. Mantén presionado el botón físico **BOOT** (GPIO9) en el módulo ESP32-C3.
2. Conecta el cable USB (o pulsa un instante **EN/RST** manteniendo presionado **BOOT**).
3. Suelta el botón **BOOT** una vez que Windows reconozca el puerto COM estable.
4. Ejecuta el flasheo indicando el puerto (ejemplo COM5):
   ```powershell
   idf.py -p COM5 flash
   ```

### 3. Monitor Serial y Telemetría
Para verificar la salida de telemetría y conexión WiFi:
```powershell
idf.py -p COM5 monitor
```
*Para salir del monitor de ESP-IDF presiona `Ctrl + ]`.*

---

## Resolución de Fallos Comunes
* **Puerto COM no aparece:** Verificar si el cable USB es solo de carga. Cambiar a cable con soporte de datos o usar puerto USB directo (no hub sin energía).
* **`PermissionError(13)`:** Otro programa (monitor serial, Arduino IDE, PuTTY) tiene tomado el puerto. Cerrar terminales previos antes de flashear.
* **Error de WiFi:** Validar que las credenciales en `apps/firmware/wifi_secrets.h` correspondan a una red 2.4 GHz (el ESP32-C3 no soporta 5 GHz).
