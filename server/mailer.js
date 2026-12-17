/** Envío de la solicitud por email al salón mediante SMTP (nodemailer). */
import nodemailer from "nodemailer";
import { config } from "./config.js";

let transporter;

export function isMailConfigured() {
  const { host, user, pass } = config.smtp;
  return Boolean(host && user && pass && config.mailTo && config.mailFrom);
}

function getTransporter() {
  transporter ??= nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
  return transporter;
}

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export async function sendBookingEmail(b) {
  const rows = [
    ["Nombre", b.name],
    ["Teléfono", b.phone],
    ["Email", b.email || "—"],
    ["Servicio", b.service],
    ["Fecha preferida", b.date],
    ["Franja", b.slot],
    ["Comentarios", b.message || "—"],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n");
  const html = `<h2>Nueva solicitud de cita</h2><table cellpadding="6">${rows
    .map(([k, v]) => `<tr><td><strong>${escapeHtml(k)}</strong></td><td>${escapeHtml(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("")}</table><p>Recuerda confirmar la cita con la clienta.</p>`;

  await getTransporter().sendMail({
    from: config.mailFrom,
    to: config.mailTo,
    replyTo: b.email || undefined,
    subject: `Solicitud de cita · ${b.service} · ${b.name}`,
    text,
    html,
  });
}
