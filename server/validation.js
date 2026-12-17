/** Validación y saneado de la solicitud de cita (misma lógica que el frontend). */
export const SERVICES = [
  "Peluquería: corte y peinado",
  "Peluquería: color y mechas",
  "Peluquería: tratamiento capilar",
  "Uñas: manicura o pedicura",
  "Estética: limpieza facial",
  "Estética: depilación con cera",
  "Estética: pestañas",
  "Estética: depilación láser",
  "Evento: recogido y maquillaje",
  "Novias: peinado y maquillaje",
  "Consulta sobre productos",
  "Otro / no lo tengo claro",
];
const SLOTS = ["Mañana", "Tarde", "Indiferente"];
const MIN_FILL_TIME_MS = 2500;

// Horario (0 = domingo … 6 = sábado). Debe coincidir con public/js/main.js.
export const OPENING_HOURS = {
  2: { open: "09:00", close: "19:00" },
  3: { open: "09:00", close: "19:00" },
  4: { open: "09:00", close: "19:00" },
  5: { open: "09:00", close: "19:00" },
  6: { open: "09:00", close: "14:00" },
};

const clean = (value, max) =>
  typeof value === "string" ? value.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max) : "";

const cleanMultiline = (value, max) =>
  typeof value === "string" ? value.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, " ").trim().slice(0, max) : "";

function todayInMadrid() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

export function validateBooking(body = {}) {
  if (typeof body !== "object" || body === null) body = {};

  const isSpam =
    Boolean(clean(body.website, 200)) ||
    (typeof body.elapsedMs === "number" && body.elapsedMs < MIN_FILL_TIME_MS);

  const data = {
    name: clean(body.name, 80),
    phone: clean(body.phone, 20),
    email: clean(body.email, 120).toLowerCase(),
    service: clean(body.service, 80),
    date: clean(body.date, 10),
    slot: clean(body.slot, 20),
    message: cleanMultiline(body.message, 800),
  };

  const errors = {};
  if (data.name.length < 2) errors.name = "Escribe tu nombre.";
  if (!/^(\+?34)?[\s-]?[6789](\d[\s-]?){8}$/.test(data.phone)) errors.phone = "Introduce un teléfono español válido (9 cifras).";
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errors.email = "Revisa el formato del email.";
  if (!SERVICES.includes(data.service)) errors.service = "Elige un servicio.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || Number.isNaN(Date.parse(data.date))) {
    errors.date = "Elige una fecha.";
  } else if (data.date < todayInMadrid()) {
    errors.date = "La fecha no puede ser anterior a hoy.";
  }
  if (!SLOTS.includes(data.slot)) data.slot = "Indiferente";
  if (!errors.date) {
    const [y, m, d] = data.date.split("-").map(Number);
    const hours = OPENING_HOURS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    if (!hours) errors.date = "Ese día estamos cerrados (domingos y lunes). Elige de martes a sábado.";
    else if (hours.close <= "15:00" && data.slot === "Tarde") errors.date = `Ese día cerramos a las ${hours.close}. Elige mañana u otro día.`;
  }
  if (body.privacy !== true) errors.privacy = "Necesitamos tu consentimiento para contactarte.";

  return { data, errors: Object.keys(errors).length ? errors : null, isSpam };
}
