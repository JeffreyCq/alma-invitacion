# Invitación de Alma

Invitación de cumpleaños con temática Moana. Sitio estático (`public/`) servido por un
pequeño backend en Express que guarda las confirmaciones de asistencia (RSVP), el muro
de deseos y la tabla de puntuación del minijuego en SQLite (usando el módulo nativo
`node:sqlite` de Node.js — sin dependencias nativas que compilar).

## Requisitos

- Node.js >= 22.5

## Desarrollo local

```powershell
npm install
npm start
```

Abre `http://localhost:3000`.

La base de datos se crea automáticamente en `data/app.db` (ignorado por git).

## Variables de entorno

| Variable  | Default               | Descripción                          |
|-----------|------------------------|---------------------------------------|
| `PORT`    | `3000`                 | Puerto HTTP del servidor              |
| `DB_PATH` | `./data/app.db`        | Ruta del archivo SQLite               |

## Docker

```powershell
docker build -t alma-invitacion .
docker run -p 3000:3000 -v alma_data:/app/data alma-invitacion
```

## Despliegue en Coolify

1. Conecta este repositorio en Coolify como una app de tipo **Dockerfile**.
2. Agrega un **volumen persistente** montado en `/app/data` — ahí vive la base de datos
   SQLite; sin esto, cada redeploy borraría las confirmaciones, deseos y puntajes.
3. Expón el puerto `3000` (o cambia la variable `PORT` si Coolify espera otro).
4. Configura tu dominio apuntando a esa app.

## Música de fondo

El reproductor en la barra superior busca el archivo `public/music/web.mp3`. Agrega ahí
una pista con licencia libre (por ejemplo de YouTube Audio Library o Pixabay Music) — si
el archivo no existe, el botón simplemente no hace nada, sin romper la página.

## Estructura

```
server.js        Backend Express (API + sirve los archivos estáticos)
package.json
Dockerfile
public/
  index.html      El sitio completo (HTML + CSS + JS)
  *.png, *.webp   Ilustraciones e íconos
  music/web.mp3   (agregar manualmente, no incluido)
```
