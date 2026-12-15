/* Página de una sede: toma dirección, horario, WhatsApp y especialidades del menú publicado
   (lo que se cambia en el panel), muestra si está abierta y le da a Google la ficha de la sede. */
(async () => {
  "use strict";
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pesos = n => "$" + Number(n || 0).toLocaleString("es-CO");
  const urlSegura = u => /^https:\/\//i.test(u || "") ? u : "";
  const id = document.body.dataset.sede;
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => { /* */ });

  let d;
  try { d = await (await fetch(`../data/menu.json?t=${Date.now()}`, { cache: "no-store" })).json(); }
  catch { return; } // sin internet: queda el texto fijo de la página

  const n = d.negocio || {}, s = (n.sedes || []).find(x => x.id === id);
  if (!s) {
    $("#sedeEstado").textContent = "Esta sede ya no está atendiendo. Mira el menú de nuestras otras sedes.";
    $("#sedeEstado").hidden = false;
    return;
  }

  const est = SS.estadoSede(s);
  if (est) { const e = $("#sedeEstado"); e.textContent = est.texto; e.classList.toggle("is-open", est.abierta); e.hidden = false; }
  const municipio = s.municipio || String(s.nombre || "").split(/\s*[·-]\s*/)[0];
  if (s.direccion) $("#sedeDireccion").textContent = `${s.direccion}, ${municipio}, Antioquia`;
  if (s.telefono) { const t = $("#sedeTelefono"); t.textContent = s.telefono; t.href = "tel:" + s.telefono.replace(/[^\d+]/g, ""); }
  if (s.whatsapp) $("#sedeWhatsapp").href = `https://wa.me/${String(s.whatsapp).replace(/\D/g, "")}?text=${encodeURIComponent(n.mensajePedido || "Hola Santa Sazón")}`;
  if (urlSegura(s.mapa)) $("#sedeMapa").href = s.mapa;
  if (urlSegura(s.resenas)) { const r = $("#sedeResena"); r.href = s.resenas; r.hidden = false; }
  const horas = SS.textoHorario(s);
  if (horas.length) $("#sedeHorario").innerHTML = horas.map(h => `<li><span>${esc(h.dias)}</span><strong>${esc(h.horas)}</strong></li>`).join("");

  /* Especialidades: la primera categoría del menú (sin los platos agotados todo el tiempo) */
  const cat = (d.menu || []).find(c => c.visible !== false);
  const platos = (cat?.grupos || []).flatMap(g => g.platos || []).filter(p => p.visible !== false && p.disponible !== false && !SS.agotadoEn(p, id)).slice(0, 6);
  /* Las .webp tienen una copia liviana en mini/. Si la foto no existe, queda solo el texto. */
  const foto = f => !f ? "" : /^https?:/i.test(f) ? urlSegura(f) : "../assets/img/platos/" + (/\.webp$/i.test(f) ? "mini/" : "") + f;
  if (platos.length) {
    $("#sedePlatos").innerHTML = platos.map(p => `<li>${foto(p.foto) ? `<img src="${esc(foto(p.foto))}" alt="${esc(p.nombre)}" width="640" height="427" loading="lazy">` : ""}<div><b>${esc(p.nombre)}</b>${p.descripcion ? `<span>${esc(p.descripcion)}</span>` : ""}${p.precio ? `<span><em>${pesos(p.precio)}</em></span>` : ""}</div></li>`).join("");
    document.querySelectorAll("#sedePlatos img").forEach(im => im.addEventListener("error", () => im.remove()));
  }

  /* Ficha para Google */
  const dias = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const ld = {
    "@context": "https://schema.org", "@type": "Restaurant",
    name: `${n.nombre || "Santa Sazón"} · ${s.nombre}`, url: location.origin + location.pathname, menu: location.origin + "/",
    image: location.origin + "/assets/img/marca/compartir.jpg", servesCuisine: "Colombiana", priceRange: "$$", acceptsReservations: true,
    telephone: s.telefono || undefined,
    address: { "@type": "PostalAddress", streetAddress: s.direccion, addressLocality: municipio, addressRegion: "Antioquia", addressCountry: "CO" },
    openingHoursSpecification: (s.horas?.semana || []).map((h, i) => h?.abre && h?.cierra ? { "@type": "OpeningHoursSpecification", dayOfWeek: dias[i], opens: h.abre, closes: h.cierra } : null).filter(Boolean),
    sameAs: n.instagram ? [`https://www.instagram.com/${n.instagram}/`] : undefined
  };
  const el = document.createElement("script");
  el.type = "application/ld+json";
  el.textContent = JSON.stringify(ld).replace(/</g, "\\u003c");
  document.head.appendChild(el);

  /* Estadísticas: una visita por sesión, con el origen (como en el menú) */
  try {
    if (!sessionStorage.getItem("ss-visita")) {
      sessionStorage.setItem("ss-visita", "1");
      const ref = (() => { try { return new URL(document.referrer).hostname; } catch { return ""; } })();
      const origen = /instagram/.test(ref) ? "Instagram" : /facebook|fb\./.test(ref) ? "Facebook" : /google\./.test(ref) ? "Google"
        : /whatsapp|wa\.me/.test(ref) ? "WhatsApp" : ref && ref !== location.hostname ? "Otra página" : "Directo";
      navigator.sendBeacon?.("/api/evento", new Blob([JSON.stringify({ eventos: [{ e: "Visitó la página", s: s.nombre, d: origen }] })], { type: "text/plain" }));
    }
  } catch { /* */ }
})();
