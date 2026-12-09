# Mi Dinero PY – Versión 1.0

PWA sin dependencias: HTML + CSS + JS, datos en IndexedDB, funciona sin conexión.

## Archivos
index.html · style.css · app.js · sw.js (modo offline) · manifest.webmanifest · icon-192/512.png · apple-touch-icon.png · test.js · e2e.py

## Publicar en GitHub Pages
1. En github.com crea un repositorio nuevo (Public), por ejemplo `mi-dinero-py`.
2. Add file → Upload files: sube el CONTENIDO de la carpeta (index.html, app.js, sw.js, etc. en la raíz, no dentro de otra carpeta) y Commit.
3. Settings → Pages → Source: Deploy from a branch → Branch: main, carpeta / (root) → Save.
4. En 1 o 2 minutos tu app queda en https://TU-USUARIO.github.io/mi-dinero-py/

Nota: el repositorio es público, pero tus datos NO se suben: viven solo en tu teléfono.

## Ejecutar en una computadora (prueba)
    cd midinero
    python3 -m http.server 8080
Abre http://localhost:8080 en Chrome o Safari. (No abras index.html con doble clic: el modo offline requiere servidor.)

## Instalar en iPhone
El iPhone necesita la app en una dirección HTTPS. Sube la carpeta completa a un hosting gratuito (Netlify Drop, Cloudflare Pages o GitHub Pages). Luego:
1. Abre la dirección en Safari.
2. Toca Compartir → Agregar a pantalla de inicio → Agregar.
3. Abre siempre la app desde ese ícono.
4. Abre la app una vez con internet; después funciona sin conexión.

## Copias de seguridad
- Respaldo → Exportar copia (JSON): guarda el archivo en Archivos/iCloud o envíalo por correo/WhatsApp.
- Respaldo → Importar copia: restaura sin duplicar lo que ya existe.
- Respaldo automático interno: cada cambio se espeja en otro almacenamiento del navegador; si IndexedDB aparece vacío, se recupera de ahí.
- La app avisa si pasan más de 7 días sin copia. Haz una al menos una vez por semana.
- Importante: iOS puede borrar datos de sitios web que no se usan por semanas. Instalada en la pantalla de inicio es más segura, pero la copia JSON es tu garantía real.

## Pruebas realizadas (en Chromium sin pantalla, no en un iPhone real)
- test.js: validación de montos, formato Gs., fechas, duplicados, totales, filtros (todas OK).
- e2e.py (13/13 OK): guardar ingreso y gasto, saldo, monto inválido, duplicado bloqueado, persistencia tras recargar y solo con IndexedDB, filtro por fecha, editar, eliminar, service worker y funcionamiento sin conexión.
- No probado: instalación y comportamiento en un iPhone físico, ni exportar/importar el archivo JSON desde Safari iOS. Pruébalo tú en el iPhone antes de cargar datos importantes.
