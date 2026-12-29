# Dado Triple — Web

Versión web del juego. Usa el mismo backend que la app móvil, así que quienes
juegan desde el navegador y desde la app comparten salas, cuentas y ranking.

## Ejecutar

```bash
npm install
npm run dev      # desarrollo, en http://localhost:5173
npm test         # pruebas
npm run build    # genera dist/, listo para publicar
npm run preview  # sirve dist/ para revisarlo
```

## Servidor

Por defecto se conecta a `https://dadosmagicos.duckdns.org`. Para usar otro
(por ejemplo, uno local), copia `.env.example` a `.env.local` y ajusta
`VITE_API_BASE`. El valor queda fijado al compilar.

## Publicar

Al subir a `main` un cambio en `web/`, el flujo `.github/workflows/deploy-web.yml`
prueba, compila y publica la web en https://dadosmagicos.duckdns.org/jugar/.
Usa los mismos secretos que el despliegue del backend y deja los archivos en
`/var/www/dadotriple-web`. También se puede lanzar a mano desde la pestaña Actions.

El servidor necesita esta configuración una sola vez, dentro del bloque `server`
de nginx que escucha en el puerto 443, sin tocar el `location /` del backend:

```nginx
location = /jugar {
    return 301 /jugar/;
}

location ^~ /jugar/assets/ {
    alias /var/www/dadotriple-web/assets/;
    expires 1y;
}

location ^~ /jugar/ {
    alias /var/www/dadotriple-web/;
    index index.html;
    add_header Cache-Control "no-cache";
}
```

Después: `nginx -t && systemctl reload nginx`.

`dist/` son archivos estáticos con rutas relativas, así que también sirve
cualquier otro hosting con HTTPS, sin reglas de redirección.

## Estructura

| Ruta | Contenido |
|---|---|
| `src/game/socket.js` | Conexión WebSocket con reintentos |
| `src/game/controller.js` | Eventos del servidor, acciones y recuperación de la partida |
| `src/game/store.js` | Estado global (Zustand) |
| `src/game/rules.js` | Reglas que necesita la interfaz |
| `src/screens/` | Pantallas |
| `src/components/` | Piezas compartidas |

La partida en curso se guarda en `sessionStorage`: al recargar la página se
vuelve a ella (el servidor espera 3 minutos). Si recargas durante tu turno, el
servidor presenta tu mejor mano por ti.
