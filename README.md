# Anime Academy — Relay de Online por Internet

Servidor minúsculo que empareja a dos jugadores por **código de sala** y reenvía
los mensajes del juego entre ellos. Permite jugar online **por internet** (no solo
LAN), tanto en el build de escritorio como en el web/móvil — ambos se conectan
como clientes de este relay.

No contiene lógica del juego: solo empareja y reenvía. Es barato de hostear.

## Probar en local

```bash
cd server
npm install
npm start            # escucha en el puerto 7788 (o $PORT)
```

Luego, en la consola del juego (DevTools) o antes de abrirlo:
```js
localStorage.setItem('aa_relay_url', 'ws://localhost:7788')
```
Recarga el juego → VS Online ahora usa **códigos de sala** en vez de IP.

## Desplegar gratis (para jugar entre casas)

Cualquier host de Node con WebSockets sirve. Ejemplos:

### Render.com (recomendado, gratis)
1. Sube la carpeta `server/` a un repo (o usa este, root = `server`).
2. New → **Web Service** → conecta el repo → Root Directory: `server`.
3. Build Command: `npm install` · Start Command: `npm start`.
4. Render expone una URL `https://...onrender.com`. Tu URL de relay es la
   versión **wss**: `wss://TU-APP.onrender.com`.

### Railway / Fly.io / Glitch
Igual: `npm install` + `node relay.js`, respeta `process.env.PORT`. Usa la URL
pública con esquema `wss://`.

## Apuntar el juego al relay

Una vez desplegado, fija la URL de una de estas formas:

- **Por jugador (sin recompilar)** — en la consola del juego:
  ```js
  localStorage.setItem('aa_relay_url', 'wss://TU-APP.onrender.com')
  ```
- **Para todos (build)** — pon la URL en `DEFAULT_RELAY_URL` en
  `src/game/network.js` y reconstruye (`npm run build:itch` / `build:web`).

Cuando hay una URL de relay configurada:
- VS Online aparece **también en el build web/móvil** (antes oculto).
- Host → **Crear sala** muestra un código (ej. `X7K2`); el otro elige
  **Unirse** y teclea ese código. No hace falta IP, router ni misma red WiFi.

## Notas
- Sin relay configurado, el online sigue funcionando en **LAN** (host comparte
  su IP local, mismo WiFi) como antes — el relay es aditivo, no rompe nada.
- El relay reenvía mensajes opacos; no ve ni almacena datos del juego.
- 1 invitado por sala; la sala se cierra cuando cualquiera se desconecta.
