/**
 * Tokes de Triana · Servidor
 * - Sirve la web estática de /public con cabeceras de seguridad.
 * - POST /api/citas: valida la solicitud, la envía por email (si SMTP está
 *   configurado) y siempre la guarda en data/citas.jsonl como respaldo.
 */
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { securityHeaders } from "./security.js";
import { createRateLimiter } from "./rate-limit.js";
import { validateBooking } from "./validation.js";
import { saveBooking } from "./storage.js";
import { sendBookingEmail, isMailConfigured } from "./mailer.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "..", "public");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", config.trustProxy);
app.use(securityHeaders);

app.post(
  "/api/citas",
  createRateLimiter({ windowMs: 15 * 60 * 1000, max: 5 }),
  express.json({ limit: "10kb" }),
  async (req, res) => {
    const { data, errors, isSpam } = validateBooking(req.body);

    // Bots: respondemos OK para no darles pistas, pero no guardamos nada.
    if (isSpam) return res.json({ ok: true });
    if (errors) return res.status(422).json({ ok: false, errors });

    if (config.requireEmail && !isMailConfigured()) {
      console.warn("[citas] Solicitud rechazada: falta configurar el email (SMTP)");
      return res.status(503).json({ ok: false, message: "Envío online no disponible" });
    }

    const booking = { ...data, receivedAt: new Date().toISOString() };

    try {
      await saveBooking(booking);
    } catch (error) {
      console.error("[citas] Error guardando la solicitud:", error);
    }

    let emailed = false;
    if (isMailConfigured()) {
      try {
        await sendBookingEmail(booking);
        emailed = true;
      } catch (error) {
        console.error("[citas] Error enviando el email:", error.message);
      }
    }

    console.info(`[citas] Nueva solicitud: ${booking.service} · ${booking.date} (${emailed ? "email enviado" : "solo guardada"})`);
    return res.status(201).json({ ok: true });
  }
);

app.use("/api", (_req, res) => res.status(404).json({ ok: false, message: "No encontrado" }));

// Errores de JSON mal formado o demasiado grande
app.use((err, _req, res, next) => {
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    return res.status(400).json({ ok: false, message: "Petición no válida" });
  }
  return next(err);
});

app.use(
  express.static(publicDir, {
    extensions: ["html"],
    setHeaders(res, filePath) {
      // Fuentes: no cambian nunca. Imágenes: una semana (al sustituirlas se
      // actualizan pronto). CSS/JS/HTML: se revalidan siempre por ETag.
      if (/\.woff2$/.test(filePath)) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      } else if (/\.(webp|jpg|png|svg)$/.test(filePath)) {
        res.setHeader("Cache-Control", "public, max-age=604800");
      } else {
        res.setHeader("Cache-Control", "no-cache");
      }
    },
  })
);

app.use((_req, res) => res.status(404).sendFile(path.join(publicDir, "404.html")));

app.listen(config.port, config.host, () => {
  console.info(`Tokes de Triana en http://${config.host}:${config.port}`);
  if (!isMailConfigured()) {
    console.warn("[citas] SMTP no configurado: las solicitudes solo se guardan en data/citas.jsonl");
  }
});
