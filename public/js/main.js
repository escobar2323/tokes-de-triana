/* =========================================================
   Tokes de Triana · Interacción
   Sin dependencias. Cada módulo se inicializa por separado.
   ========================================================= */

const CONFIG = {
  whatsappNumber: "34657139652",
  apiEndpoint: "/api/citas",
  // En la vista previa estática (sin servidor) el formulario se envía por WhatsApp.
  preview: document.documentElement.dataset.mode === "preview",
  mapsLink: "https://www.google.com/maps/search/?api=1&query=Avenida+Santa+Cecilia+18+41010+Sevilla",
  mapEmbedUrl:
    "https://www.google.com/maps?q=Avenida%20Santa%20Cecilia%2018%2C%2041010%20Sevilla&output=embed",
};

/* Horario del salón (0 = domingo … 6 = sábado), en hora de Madrid.
   Debe coincidir con server/validation.js y con la tabla del HTML. */
const OPENING_HOURS = {
  2: { open: "09:00", close: "19:00" },
  3: { open: "09:00", close: "19:00" },
  4: { open: "09:00", close: "19:00" },
  5: { open: "09:00", close: "19:00" },
  6: { open: "09:00", close: "14:00" },
};

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Header con fondo al hacer scroll ---------- */
function initHeader() {
  const header = $("[data-header]");
  if (!header) return;
  const update = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
  update();
  window.addEventListener("scroll", update, { passive: true });
}

/* ---------- Menú móvil ---------- */
function initNav() {
  const toggle = $("[data-nav-toggle]");
  const nav = $("[data-nav]");
  if (!toggle || !nav) return;

  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
    if (open) $("a", nav)?.focus();
  };

  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });
  window.matchMedia("(min-width: 960px)").addEventListener("change", (mq) => {
    if (mq.matches) setOpen(false);
  });
}

/* ---------- Enlace activo según la sección visible ---------- */
function initScrollSpy() {
  const links = $$(".nav-list a[href^='#']");
  const sections = links.map((link) => $(link.getAttribute("href"))).filter(Boolean);
  if (!sections.length || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) =>
          link.classList.toggle("is-current", link.getAttribute("href") === `#${entry.target.id}`)
        );
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((section) => observer.observe(section));
}

/* ---------- Animaciones de entrada ---------- */
function initReveal() {
  const items = $$(".reveal");
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  items.forEach((el) => observer.observe(el));
}

/* ---------- Filtro de servicios ---------- */
function initServiceFilter() {
  const toolbar = $("[data-filters]");
  const cards = $$("[data-service-grid] [data-category]");
  const status = $("[data-filter-status]");
  if (!toolbar || !cards.length) return;

  toolbar.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    const filter = button.dataset.filter;

    $$("[data-filter]", toolbar).forEach((chip) => {
      const active = chip === button;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });

    let visible = 0;
    cards.forEach((card) => {
      const show = filter === "todos" || card.dataset.category === filter;
      card.hidden = !show;
      card.classList.remove("is-entering");
      if (show) {
        visible += 1;
        void card.offsetWidth; // reinicia la animación
        card.classList.add("is-entering");
      }
    });
    if (status) status.textContent = `${visible} servicios mostrados: ${button.textContent.trim()}`;
  });
}

/* ---------- Botones "Reservar este servicio" ---------- */
function initBookingShortcuts() {
  const select = $("#f-service");
  const target = $("#cita");
  $$("[data-book]").forEach((button) => {
    button.addEventListener("click", () => {
      if (select) {
        const wanted = button.dataset.book;
        const option = [...select.options].find((opt) => opt.value === wanted);
        select.value = option ? wanted : "Otro / no lo tengo claro";
        select.dispatchEvent(new Event("change"));
      }
      target?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      window.setTimeout(() => $("#f-name")?.focus({ preventScroll: true }), prefersReducedMotion ? 0 : 700);
    });
  });
}

/* ---------- Formulario de cita ---------- */
const validators = {
  name: (v) => (v.trim().length >= 2 ? "" : "Escribe tu nombre."),
  phone: (v) =>
    /^(\+?34)?[\s-]?[6789](\d[\s-]?){8}$/.test(v.trim())
      ? ""
      : "Introduce un teléfono español válido (9 cifras).",
  email: (v) =>
    !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Revisa el formato del email.",
  service: (v) => (v ? "" : "Elige un servicio."),
  date: (v, el) => {
    if (!v) return "Elige una fecha.";
    if (v < todayISO()) return "La fecha no puede ser anterior a hoy.";
    const hours = OPENING_HOURS[weekdayOf(v)];
    if (!hours) return "Ese día estamos cerrados (domingos y lunes). Elige de martes a sábado.";
    if (hours.close <= "15:00" && el.form?.elements.slot.value === "Tarde") {
      return `Ese día cerramos a las ${hours.close}. Elige mañana u otro día.`;
    }
    return "";
  },
  privacy: (_v, el) => (el.checked ? "" : "Necesitamos tu consentimiento para contactarte."),
};

function todayISO() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

function weekdayOf(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

/** Día de la semana y hora actuales en Sevilla, sea cual sea la zona del visitante. */
function nowInMadrid() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Madrid",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value])
  );
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  return { day, time: `${parts.hour}:${parts.minute}` };
}

function formatDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
}

function initBookingForm() {
  const form = $("[data-booking-form]");
  if (!form) return;
  const status = $("[data-form-status]", form);
  const submit = $("[data-submit]", form);
  const dateInput = $("#f-date");
  const renderedAt = Date.now();

  if (dateInput) dateInput.min = todayISO();

  const showError = (name, message) => {
    const el = form.elements[name];
    const field = (el.length ? el[0] : el).closest(".field");
    const slot = $(`[data-error-for="${name}"]`, form);
    field?.classList.toggle("has-error", Boolean(message));
    if (slot) slot.textContent = message;
    (el.length ? el[0] : el).setAttribute("aria-invalid", message ? "true" : "false");
  };

  const validateField = (name) => {
    const el = form.elements[name];
    const message = validators[name](el.value ?? "", el);
    showError(name, message);
    return message;
  };

  const validateAll = () => {
    const errors = Object.keys(validators).filter((name) => validateField(name));
    if (errors.length) form.elements[errors[0]].focus();
    return errors.length === 0;
  };

  Object.keys(validators).forEach((name) => {
    const el = form.elements[name];
    el.addEventListener("blur", () => validateField(name));
    el.addEventListener("input", () => {
      if (el.closest(".field")?.classList.contains("has-error")) validateField(name);
    });
    el.addEventListener("change", () => {
      if (el.closest(".field")?.classList.contains("has-error")) validateField(name);
    });
  });

  // La franja afecta a la validez de la fecha (sábado por la tarde está cerrado)
  [...form.elements.slot].forEach((radio) =>
    radio.addEventListener("change", () => {
      if (form.elements.date.value) validateField("date");
    })
  );
  form.elements.date.addEventListener("change", () => validateField("date"));

  const setStatus = (type, html) => {
    status.className = `form-status ${type ? `is-${type}` : ""}`;
    status.innerHTML = html;
  };

  const collect = () => ({
    name: form.elements.name.value.trim(),
    phone: form.elements.phone.value.trim(),
    email: form.elements.email.value.trim(),
    service: form.elements.service.value,
    date: form.elements.date.value,
    slot: form.elements.slot.value,
    message: form.elements.message.value.trim(),
    privacy: form.elements.privacy.checked,
    website: form.elements.website.value, // honeypot
    elapsedMs: Date.now() - renderedAt,
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setStatus("", "");
    if (!validateAll()) return;

    if (CONFIG.preview) {
      const link = document.createElement("a");
      link.href = whatsappUrl(collect());
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = "Enviar mi solicitud por WhatsApp";
      status.className = "form-status is-success";
      status.replaceChildren(
        "Tu solicitud está lista. En esta versión de la web se envía por WhatsApp: ",
        link
      );
      return;
    }

    submit.classList.add("is-loading");
    submit.disabled = true;
    try {
      const response = await fetch(CONFIG.apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(collect()),
      });
      const result = await response.json().catch(() => ({}));

      if (response.ok && result.ok) {
        form.reset();
        if (dateInput) dateInput.min = todayISO();
        setStatus(
          "success",
          "<strong>¡Solicitud recibida!</strong> Te llamaremos o escribiremos para confirmar el día y la hora."
        );
      } else if (response.status === 503) {
        setStatus(
          "error",
          'Ahora mismo las citas se gestionan por WhatsApp. Pulsa <strong>Enviar por WhatsApp</strong> (tus datos ya van incluidos) o llámanos al <a href="tel:+34955382103">955 38 21 03</a>.'
        );
      } else if (response.status === 422 && result.errors) {
        Object.entries(result.errors).forEach(([name, message]) => showError(name, message));
        setStatus("error", "Revisa los campos marcados.");
      } else {
        throw new Error(result.message || `HTTP ${response.status}`);
      }
    } catch (error) {
      console.warn("[cita] No se pudo enviar la solicitud:", error.message);
      setStatus(
        "error",
        'No hemos podido enviar la solicitud ahora mismo. Pulsa <strong>Enviar por WhatsApp</strong> o llámanos al <a href="tel:+34955382103">955 38 21 03</a>.'
      );
    } finally {
      submit.classList.remove("is-loading");
      submit.disabled = false;
      status.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "nearest" });
    }
  });

  /* Alternativa: enlace a WhatsApp con el mensaje redactado.
     Es un <a> normal cuyo href se actualiza al escribir: funciona aunque
     el navegador bloquee ventanas emergentes. */
  const whatsappLink = $("[data-whatsapp]", form);
  const updateWhatsappLink = () => {
    if (whatsappLink) whatsappLink.href = whatsappUrl(collect());
  };
  form.addEventListener("input", updateWhatsappLink);
  form.addEventListener("change", updateWhatsappLink);
  form.addEventListener("reset", () => setTimeout(updateWhatsappLink));
  updateWhatsappLink();
}

function whatsappUrl(data) {
  const lines = [
    "Hola, Tokes de Triana. Me gustaría pedir cita:",
    data.name && `• Nombre: ${data.name}`,
    data.service && `• Servicio: ${data.service}`,
    data.date && `• Fecha preferida: ${formatDate(data.date)} (${data.slot.toLowerCase()})`,
    data.phone && `• Teléfono: ${data.phone}`,
    data.message && `• Comentarios: ${data.message}`,
  ].filter(Boolean);
  return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
}

/* ---------- Lightbox de la galería ---------- */
function initLightbox() {
  const dialog = $("[data-lightbox-dialog]");
  const img = $("[data-lightbox-img]");
  if (!dialog || !img || typeof dialog.showModal !== "function") return;

  $$("[data-lightbox]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const thumb = $("img", trigger);
      img.src = trigger.dataset.lightbox;
      img.alt = thumb?.alt ?? "";
      dialog.showModal();
    });
  });
  $("[data-lightbox-close]")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close(); // clic en el fondo
  });
}

/* ---------- Mapa bajo demanda (privacidad y rendimiento) ---------- */
function initMap() {
  const map = $("[data-map]");
  const button = $("[data-map-load]");
  if (!map || !button) return;
  if (CONFIG.preview) {
    // Sin iframes externos: enlace directo a Google Maps
    const link = document.createElement("a");
    link.className = button.className;
    link.href = CONFIG.mapsLink;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Abrir en Google Maps";
    button.replaceWith(link);
    const note = $(".map-facade p", map);
    if (note) note.textContent = "Avda. Santa Cecilia, 18 · 41010 Triana, Sevilla";
    return;
  }
  button.addEventListener("click", () => {
    const iframe = document.createElement("iframe");
    iframe.src = CONFIG.mapEmbedUrl;
    iframe.title = "Mapa de ubicación de Tokes de Triana";
    iframe.loading = "lazy";
    iframe.referrerPolicy = "no-referrer-when-downgrade";
    map.replaceChildren(iframe);
  });
}

/* ---------- Barra fija móvil ---------- */
function initMobileBar() {
  const bar = $("[data-mobile-bar]");
  const hero = $("#inicio");
  const booking = $("#cita");
  if (!bar || !hero || !("IntersectionObserver" in window)) return;

  let heroVisible = true;
  let bookingVisible = false;
  const update = () => bar.classList.toggle("is-visible", !heroVisible && !bookingVisible);

  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    update();
  }).observe(hero);
  if (booking) {
    new IntersectionObserver(([entry]) => {
      bookingVisible = entry.isIntersecting;
      update();
    }).observe(booking);
  }
}

/* ---------- Horario: día de hoy y "Abierto ahora" ---------- */
function initOpeningStatus() {
  const status = $("[data-hours-status]");
  if (!status) return;

  const render = () => {
    const { day, time } = nowInMadrid();
    $$("[data-day]").forEach((row) =>
      row.classList.toggle("is-today", row.dataset.day.split(" ").map(Number).includes(day))
    );

    const today = OPENING_HOURS[day];
    let text;
    let open = false;
    if (today && time >= today.open && time < today.close) {
      open = true;
      text = `Abierto ahora · hasta las ${today.close}`;
    } else if (today && time < today.open) {
      text = `Cerrado ahora · abrimos hoy a las ${today.open}`;
    } else {
      const next = [1, 2, 3, 4, 5, 6, 7].map((i) => (day + i) % 7).find((d) => OPENING_HOURS[d]);
      const names = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
      const when = next === (day + 1) % 7 ? "mañana" : `el ${names[next]}`;
      text = `Cerrado ahora · abrimos ${when} a las ${OPENING_HOURS[next].open}`;
    }
    status.textContent = text;
    status.className = `hours-status ${open ? "is-open" : "is-closed"}`;
  };

  render();
  window.setInterval(render, 60 * 1000);
}

function initYear() {
  const el = $("[data-year]");
  if (el) el.textContent = String(new Date().getFullYear());
}

[
  initHeader,
  initNav,
  initScrollSpy,
  initReveal,
  initServiceFilter,
  initBookingShortcuts,
  initBookingForm,
  initLightbox,
  initMap,
  initMobileBar,
  initOpeningStatus,
  initYear,
].forEach((init) => {
  try {
    init();
  } catch (error) {
    console.error(`[${init.name}]`, error);
  }
});
