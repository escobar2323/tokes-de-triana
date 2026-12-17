# Tokes de Triana · Web

Web de una sola página para **Tokes de Triana**, peluquería y centro de estética en Triana (Sevilla), con solicitud de cita online.

## Ejecutar en local

Requiere **Node.js 22 o superior**.

```powershell
cd tokes-de-triana
npm install
npm start
```

Abre <http://127.0.0.1:3000>. Para desarrollo con recarga automática del servidor: `npm run dev`.

Sin `.env` funciona igual: las solicitudes de cita se guardan en `data/citas.jsonl`, pero no se envían por email.

## Estructura

```
tokes-de-triana/
├── package.json           Scripts y dependencias (express, nodemailer)
├── .env.example           Variables de entorno (copiar a .env)
├── server/
│   ├── index.js           Servidor: estáticos + POST /api/citas
│   ├── config.js          Lee las variables de entorno
│   ├── security.js        Cabeceras de seguridad y CSP
│   ├── rate-limit.js      Límite de 5 solicitudes / 15 min por IP
│   ├── validation.js      Validación y saneado en servidor
│   ├── storage.js         Respaldo en data/citas.jsonl
│   └── mailer.js          Envío del aviso por email (SMTP)
├── data/                  Solicitudes guardadas (no subir a git)
└── public/
    ├── index.html         Página principal
    ├── privacidad.html    Política de privacidad (con datos por completar)
    ├── aviso-legal.html   Aviso legal (con datos por completar)
    ├── 404.html
    ├── robots.txt, sitemap.xml
    ├── css/styles.css
    ├── js/main.js
    ├── fonts/             Cormorant Garamond + Manrope (auto-alojadas)
    └── img/               Fotos WebP optimizadas + og.jpg + favicon.svg
```

## Funcionalidades

- **Menú responsive** con menú a pantalla completa en móvil (cierra con Esc o al elegir sección) y resaltado de la sección activa.
- **Filtro de servicios** por categoría; cada servicio tiene un botón que preselecciona el servicio en el formulario y lleva a él.
- **Formulario de cita**: validación en tiempo real y en servidor, anti-spam (honeypot + tiempo mínimo de relleno + límite por IP), envío por email si hay SMTP y respaldo en archivo siempre.
- **Horario** (martes a viernes 9:00–19:00, sábado 9:00–14:00, domingo y lunes cerrado) con aviso «Abierto/Cerrado ahora» en hora de Sevilla. El formulario no admite domingos, lunes ni sábado por la tarde. Si cambia el horario, hay que actualizarlo en 4 sitios: la tabla de `index.html`, el JSON-LD de `index.html`, `OPENING_HOURS` en `js/main.js` y `OPENING_HOURS` en `server/validation.js`.
- **Enviar por WhatsApp**: abre WhatsApp con el mensaje ya redactado con los datos del formulario.
- **Galería con lightbox** (accesible, cierra con Esc o clic fuera).
- **Mapa de Google bajo demanda**: no se carga ni pone cookies hasta que se pulsa «Mostrar mapa».
- **Barra fija en móvil** con «Llamar» y «Pedir cita».
- **SEO**: título y descripción, Open Graph, datos estructurados `BeautySalon`, encabezados jerárquicos, `alt` en todas las imágenes, `robots.txt` y `sitemap.xml`.
- **Rendimiento**: sin frameworks, imágenes WebP con `loading="lazy"`, precarga de la imagen principal y de las fuentes, fuentes locales con `font-display: swap`.
- **Accesibilidad**: enlace «saltar al contenido», foco visible, `aria` en menú, filtros y errores, contraste AA, respeta `prefers-reduced-motion`.
- **Seguridad**: CSP estricta, `X-Frame-Options`, `nosniff`, límite de tamaño del JSON, escape de HTML en el email, secretos solo en `.env`.

## Configuración pendiente (antes de publicar)

| Pendiente | Dónde |
|---|---|
| **Confirmar la dirección** (Avda. Santa Cecilia 18, 41010; sale de un directorio online, no de su Instagram) | `index.html` (contacto + JSON-LD), `js/main.js` (`mapEmbedUrl`), páginas legales |
| **Confirmar que el 657 13 96 52 tiene WhatsApp** | `js/main.js` (`whatsappNumber`) y enlaces `wa.me` |
| **Lista real de servicios** y, si se quiere, precios | `index.html` + `server/validation.js` (`SERVICES`, debe coincidir con el `<select>`) |
| **Fotos propias del salón** (ahora son fotos de stock de Unsplash) | `public/img/`: sustituir manteniendo el nombre, en WebP ~900 px |
| **Datos legales** (titular, NIF, email, plazos), marcados en amarillo | `privacidad.html`, `aviso-legal.html` |
| **Email**: SMTP para recibir las solicitudes | `.env` (ver `.env.example`) |
| **Dominio tokesdetriana.com**: registrarlo (si no es vuestro aún), apuntar su DNS al hosting y activar HTTPS. Si se usa `www.`, redirigir a la versión sin `www` (o cambiar las URLs) | Proveedor del dominio y hosting |

## Despliegue

### En Render (recomendado, ya configurado en `render.yaml`)

1. Sube este repositorio a GitHub (privado): `git remote add origin <url>` y `git push -u origin main`.
2. En render.com: **New → Blueprint**, elige el repositorio y confirma. Render lee `render.yaml`.
3. En el servicio, pestaña **Environment**, rellena `SMTP_*`, `MAIL_FROM` y `MAIL_TO`.
4. Pestaña **Settings → Custom Domains**: ya aparecen `tokesdetriana.com` y `www`. Copia los registros DNS que indica Render (un `A` para el dominio y un `CNAME` para `www`) en el panel de tu proveedor de dominio. Render emite el certificado HTTPS solo y redirige `www` al dominio principal.
5. Plan gratuito: el servicio "se duerme" tras 15 min sin visitas y la primera visita tarda unos 30–50 s. Para una web de negocio conviene el plan Starter (unos 7 $/mes).

### Vista previa estática

`npm run build:preview` genera en `.preview/` una copia sin servidor (formulario por WhatsApp, mapa como enlace) para enseñarla.

### Cualquier otro hosting con Node.js

1. `npm install --omit=dev` y `npm start`.
2. Definir las variables de `.env.example` en el panel del hosting. Detrás de un proxy, `TRUST_PROXY=1` y `HOST=0.0.0.0`.
3. Activar HTTPS (y, ya con HTTPS, añadir `Strict-Transport-Security`).
4. `data/citas.jsonl` contiene datos personales: en hostings con disco efímero se pierde al reiniciar, así que el email debe estar configurado.

## Mejoras recomendadas

- Reseñas reales de Google (widget o API de Google Places) en lugar de testimonios inventados.
- Reserva con agenda real (Booksy, Fresha o Treatwell, si ya los usan) en vez de solicitud a confirmar.
- Página propia para Novias y para Láser, que posicionan bien en búsquedas locales.
- Ficha de Google Business Profile enlazada y coherente con la web (nombre, dirección, teléfono).
- Precios orientativos «desde…» para los servicios más pedidos.
