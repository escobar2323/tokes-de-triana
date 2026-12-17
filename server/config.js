/** Configuración leída de variables de entorno (.env). Nunca se envía al navegador. */
const env = process.env;

export const config = {
  port: Number(env.PORT) || 3000,
  host: env.HOST || "127.0.0.1",
  // Número de proxies delante (Nginx, Render, Railway...). 0 en local.
  trustProxy: Number(env.TRUST_PROXY) || 0,
  smtp: {
    host: env.SMTP_HOST || "",
    port: Number(env.SMTP_PORT) || 587,
    secure: env.SMTP_SECURE === "true",
    user: env.SMTP_USER || "",
    pass: env.SMTP_PASS || "",
  },
  mailFrom: env.MAIL_FROM || "",
  mailTo: env.MAIL_TO || "",
  // En producción (Render define RENDER=true) el disco se borra al reiniciar:
  // sin email configurado, las solicitudes se perderían, así que se rechazan.
  requireEmail: env.REQUIRE_EMAIL === "true" || env.RENDER === "true",
};
