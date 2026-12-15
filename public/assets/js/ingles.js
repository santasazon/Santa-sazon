/* =====================================================================
   SANTA SAZÓN · MENÚ EN INGLÉS
   Solo se carga cuando el cliente escoge "EN". La página sigue trabajando en
   español por dentro (pedidos, WhatsApp y Números): aquí solo se cambia lo que se VE.
   - Textos fijos de la página: están en FIJOS, aquí abajo.
   - Platos, bebidas, hoteles…: están en menu.json ("ingles") y se editan en el
     panel (Restaurante → Menú en inglés). Si un texto no tiene traducción, sale en español.
   ===================================================================== */
window.SS_INGLES = (() => {
  "use strict";
  const FIJOS = {
    /* Encabezado y portada */
    "Pedir": "Order", "Más": "More", "Bebidas": "Drinks", "Domicilios": "Delivery", "Eventos": "Events",
    "Hoteles aliados": "Partner hotels", "Nuestra historia": "Our story", "Sedes y horario": "Location & hours",
    "🔥 Promos": "🔥 Deals", "Instalar el menú en el celular": "Install the menu on your phone",
    "Santa Sazón, ir al inicio": "Santa Sazón, go to the top", "Categorías del menú": "Menu categories",
    "Ver categorías anteriores": "Previous categories", "Ver más categorías": "More categories",
    "Restaurante y Eventos": "Restaurant & Events", "Desde 2016": "Since 2016",
    "Especialistas en": "Specialists in", "comida colombiana": "Colombian food",
    "Sabor paisa hecho en familia, con amor, calidad y dedicación. Aquí la vida sabe mejor cuando se comparte.":
      "Family-made flavors from the Paisa region, prepared with love, quality and care. Life tastes better when it's shared.",
    "Pide por WhatsApp": "Order on WhatsApp", "Pedir por WhatsApp": "Order on WhatsApp", "Ver el menú": "See the menu",
    "Domicilios cercanos": "Local delivery", "Abierto todos los días": "Open every day",
    /* Menú */
    "Buscar un plato… (ej. trucha, pechuga, desayuno)": "Search for a dish… (e.g. trout, chicken, breakfast)",
    "Buscar un plato": "Search for a dish", "No encontramos platos con esa búsqueda.": "No dishes match your search.",
    "Cargando el menú…": "Loading the menu…",
    "No pudimos cargar el menú. Revisa tu conexión y recarga la página.": "We couldn't load the menu. Check your connection and reload the page.",
    "Estás viendo el menú de": "You are viewing the menu for", "¿Desde qué sede vas a pedir?": "Which location are you ordering from?",
    "Así ves lo que hay disponible hoy en tu sede.": "This shows you what is available today at your location.", "Sede": "Location",
    "Foto próximamente": "Photo coming soon", "Fotos próximamente": "Photos coming soon", "Próximamente": "Coming soon",
    "precio próximamente": "price coming soon", "Agotado por hoy": "Sold out today", "Agotado": "Sold out",
    "+ Agregar": "+ Add", "Agregar": "Add", "desde": "from", "ahora no está disponible": "not available right now",
    "Aprovecha": "Don't miss out", "Promociones de hoy": "Today's deals", "Promoción": "Special offer",
    "Pide 2 y paga 1": "Order 2, pay for 1", "2x1: pide 2 y paga 1": "2-for-1: order 2, pay for 1",
    "Solo hoy": "Today only", "Hasta mañana": "Until tomorrow", "Pedir →": "Order →", "Hoy": "Today",
    "Para acompañar": "To go with your meal", "Toca una bebida para agregarla a tu pedido.": "Tap a drink to add it to your order.",
    "(opcional)": "(optional)", "(precio por confirmar)": "(price to be confirmed)",
    "Quitar uno": "Remove one", "Agregar uno": "Add one", "Cerrar": "Close", "Foto anterior": "Previous photo", "Foto siguiente": "Next photo",
    /* Etiquetas e íconos de fábrica */
    "Nuevo": "New", "Especialidad": "Specialty", "Recomendado": "Recommended", "Plato estrella": "Signature dish",
    "El más pedido": "Most popular", "Del chef": "Chef's choice", "Tradicional": "Traditional", "Para compartir": "To share",
    "Fin de semana": "Weekend", "De temporada": "Seasonal", "Edición limitada": "Limited edition",
    "Vegetariano": "Vegetarian", "Picante": "Spicy", "Receta de la casa": "House recipe", "Para niños": "For kids",
    "Saludable": "Healthy", "Sin gluten": "Gluten free", "Sin lactosa": "Lactose free", "Sale rápido": "Quick to serve",
    "Porción grande": "Large portion", "Alto en proteína": "High in protein", "Del mar": "Seafood",
    /* Domicilios, eventos, hoteles, historia y sedes */
    "Te lo llevamos": "We bring it to you",
    "Arma tu pedido en el menú y envíalo por WhatsApp a la sede más cercana.": "Build your order from the menu and send it on WhatsApp to the nearest location.",
    "Cobertura": "Delivery area", "Costo del domicilio": "Delivery fee",
    "Celebra con nosotros": "Celebrate with us", "Cotizar mi evento": "Get a quote for my event", "¿Con qué sede quieres cotizar?": "Which location should quote your event?",
    "Dónde hospedarte": "Where to stay",
    "¿Vienes de visita? Te recomendamos estos hoteles con los que tenemos convenio.": "Visiting? We recommend these partner hotels.",
    "Ver más": "Read more", "Sobre el hotel": "About the hotel", "Beneficio Santa Sazón": "Santa Sazón perk", "Cómo llegar": "Directions", "Ver hotel": "View hotel",
    "Santa Sazón nació en 2016 en Abejorral, del sueño de una mujer que encontró en su pasión por la cocina la oportunidad de transformar una necesidad en un proyecto de vida. Hoy, desde Abejorral, seguimos construyendo esta historia como una empresa familiar que trabaja con amor, calidad y dedicación.":
      "Santa Sazón was born in Abejorral in 2016, from the dream of a woman whose passion for cooking turned a time of need into her life's work. Today, still in Abejorral, we keep building this story as a family business that works with love, quality and dedication.",
    "Apoyamos a los campesinos comprando directamente los frutos de su trabajo, y generamos oportunidades para mujeres cabeza de hogar, que son parte fundamental de nuestro equipo.":
      "We support local farmers by buying directly from them, and we create opportunities for women who are heads of their households and an essential part of our team.",
    "“Un sabor que te hará decir: tenemos que volver.”": "“A flavor that will make you say: we have to come back.”",
    "Visítanos": "Visit us", "Horario": "Hours", "Déjanos tu reseña": "Leave us a review", "Ver la sede": "View location (in Spanish)",
    "Síguenos en Instagram": "Follow us on Instagram",
    "Santa Sazón Restaurante y Eventos": "Santa Sazón Restaurant & Events",
    "Precios en pesos colombianos. Sujetos a cambios sin previo aviso.": "Prices in Colombian pesos (COP). Subject to change without notice.",
    "Aviso de privacidad": "Privacy notice (in Spanish)",
    /* Escoger sede */
    "¿A qué sede quieres escribir?": "Which location do you want to message?",
    "Te abrimos WhatsApp con la sede que elijas.": "We'll open WhatsApp with the location you choose.",
    /* Pedido */
    "Ver mi pedido": "View my order", "Mi pedido": "My order", "Total productos": "Items total",
    "El valor del domicilio se confirma por WhatsApp.": "The delivery fee is confirmed on WhatsApp.",
    "¿Cómo lo quieres?": "How would you like it?", "Domicilio": "Delivery", "Recoger en el restaurante": "Pick up at the restaurant",
    "Nombre": "Name", "Dirección y barrio": "Address and neighborhood", "Ej. Cra 50 #20-10, barrio Centro, apto 301": "E.g. Cra 50 #20-10, Centro, apt 301",
    "Forma de pago": "Payment method", "Efectivo": "Cash", "Transferencia": "Bank transfer", "Tarjeta": "Card",
    "Nota para la cocina": "Note for the kitchen", "Ej. sin cebolla, la carne bien asada…": "E.g. no onion, meat well done…",
    "Tus datos solo se envían por WhatsApp.": "Your details are only sent through WhatsApp.",
    "Enviar pedido por WhatsApp": "Send order on WhatsApp", "Vaciar pedido": "Empty order", "¿Vaciar todo el pedido?": "Empty the whole order?",
    "Tu pedido está vacío. Agrega platos desde el menú.": "Your order is empty. Add dishes from the menu.", "agrega otro gratis": "add another one free",
    "¡Listo! Tu pedido se abrió en WhatsApp.": "All set! Your order opened in WhatsApp.",
    "Toca": "Tap", "Enviar": "Send", "en WhatsApp para que nos llegue. Si no se abrió, usa el botón de abajo.": "in WhatsApp so we receive it. If it didn't open, use the button below.",
    "Abrir WhatsApp otra vez": "Open WhatsApp again", "Hacer otro pedido": "Start another order",
    "¿Sigues ahí? Tu pedido se va a borrar en": "Are you still there? Your order will be cleared in", "segundos.": "seconds.", "Sigo aquí": "I'm still here",
    "El pedido se borró por inactividad": "The order was cleared due to inactivity",
    "Vista previa · así se verá cuando publiques. Los clientes todavía no lo ven.": "Preview · this is how it will look once you publish. Customers can't see it yet.",
    "Estos platos ya no se pueden pedir a esta hora y se quitaron del pedido:": "These dishes can no longer be ordered at this time and were removed from your order:",
    /* Horario */
    "Cerrado": "Closed", "Abierto": "Open", "Festivos": "Holidays"
  };

  const DIAS = { domingo: "Sunday", lunes: "Monday", martes: "Tuesday", "miércoles": "Wednesday", jueves: "Thursday", viernes: "Friday", "sábado": "Saturday", festivo: "holiday" };
  const MESES = { ene: "Jan", feb: "Feb", mar: "Mar", abr: "Apr", may: "May", jun: "Jun", jul: "Jul", ago: "Aug", sep: "Sep", oct: "Oct", nov: "Nov", dic: "Dec" };
  const D = "domingos?|lunes|martes|miércoles|jueves|viernes|sábados?|festivos";
  const dia = d => DIAS[d.toLowerCase()] || DIAS[d.toLowerCase().replace(/s$/, "")] || d;
  const dias = (t, plural) => t.split(/, | y /).map(x => dia(x) + (plural ? "s" : "")).join(", ").replace(/, ([^,]*)$/, " and $1");
  const clave = s => String(s ?? "").replace(/\s+/g, " ").trim();

  /* Recibe las traducciones del panel y devuelve la función que traduce un texto */
  function traductor(propios = {}) {
    const exacto = new Map(), suave = new Map();
    for (const [es, en] of [...Object.entries(FIJOS), ...Object.entries(propios || {})]) {
      const v = String(en ?? "").trim(); if (!v) continue;
      exacto.set(clave(es), v); suave.set(clave(es).toLowerCase(), v);
    }
    const buscar = s => exacto.get(s) ?? suave.get(s.toLowerCase());
    /* Textos que cambian (horas, cantidades, fechas…) */
    const REGLAS = [
      [/^Abierto · cierra a las (.+)$/, m => `Open · closes at ${m[1]}`],
      [/^Cerrado · abre hoy a las (.+)$/, m => `Closed · opens today at ${m[1]}`],
      [/^Cerrado · abre mañana a las (.+)$/, m => `Closed · opens tomorrow at ${m[1]}`],
      [/^Cerrado · abre el (\S+) a las (.+)$/, m => `Closed · opens ${dia(m[1])} at ${m[2]}`],
      [/^(.+) está cerrada ahora \((.+)\)\. Puedes enviar tu pedido y te responden cuando abran\.$/,
        m => `${m[1]} is closed right now (${tr("Cerrado · " + m[2]).replace(/^Closed · /, "")}). You can send your order and they will reply when they open.`],
      [new RegExp(`^(${D}) (a|y) (${D})$`, "i"), m => `${dia(m[1])}${m[2] === "a" ? " to " : " and "}${dia(m[3])}`],
      [new RegExp(`^(${D})$`, "i"), m => dia(m[1])],
      [new RegExp(`^((?:${D})(?:(?:, | y )(?:${D}))+)$`, "i"), m => dias(m[1], true)],
      [new RegExp(`^Se pide(?: ((?:${D})(?:(?:, | y )(?:${D}))*))?(?: de (\\d[^·]+) a (\\d[^·]+))?$`, "i"),
        m => `Available${m[1] ? " " + dias(m[1], true) : ""}${m[2] ? ` from ${m[2]} to ${m[3]}` : ""}`],
      [/^(\d+:\d\d [ap]\.m\.) a (\d+:\d\d [ap]\.m\.)$/, m => `${m[1]} to ${m[2]}`],
      [/^Hoy desde las ([^·]+)$/, m => `Today from ${m[1]}`],
      [/^Hasta el (\d+) (\S+)$/, m => `Until ${MESES[m[2]] || m[2]} ${m[1]}`],
      [/^Hasta el (\S+)$/, m => `Until ${dia(m[1])}`],
      [/^Promoción (-[^·]+)$/, m => `Special offer ${m[1]}`],
      [/^Promo (.+)$/, m => `Deal ${tr(m[1])}`],
      [/^solo (.+)$/, m => `${m[1]} only`],
      [/^Menú de (.+)$/, m => `Menu for ${m[1]}`],
      [/^(\d+) × (.+) agregado al pedido$/, m => `${m[1]} × ${tr(m[2])} added to your order`],
      [/^Quitar uno de (.+)$/, m => `Remove one ${tr(m[1])}`],
      [/^Agregar uno de (.+)$/, m => `Add one ${tr(m[1])}`],
      [/^Ver las (\d+) fotos de (.+)$/, m => `View the ${m[1]} photos of ${m[2]}`],
      [/^Ver foto (\d+)$/, m => `View photo ${m[1]}`],
      [/^foto (\d+)$/, m => `photo ${m[1]}`],
      [/^(\d+) fotos$/, m => `${m[1]} photos`],
      [/^Jugo de (.+)$/i, m => { const f = buscar(m[1]); return f && f.replace(/^([^(]+?)( \(.*\))?$/, "$1 juice$2"); }],
      [/^(.+), (\$[\d.]+|agotado por hoy|precio próximamente)$/, m => `${tr(m[1])}, ${tr(m[2])}`],
      [/^(.+) (\+\$[\d.]+)$/, m => `${tr(m[1])} ${m[2]}`],
      [/^(.+) \(precio por confirmar\)$/, m => `${tr(m[1])} (price to be confirmed)`],
      /* "Carne: Res" o "Adiciones: Maicitos, Tocineta" (lo que escogió en el pedido) */
      [/^([^:]+): (.+)$/, m => { const a = buscar(m[1]) || (/^Abierto|^Cerrado/.test(m[2]) ? m[1] : ""); return a && `${a}: ${buscar(m[2]) || (/ · /.test(m[2]) ? tr(m[2]) : m[2].split(", ").map(tr).join(", "))}`; }],
      /* Emoji al comienzo: "🔥 Pide 2 y paga 1" */
      [/^((?:\p{Extended_Pictographic}|️|‍)+) (.+)$/u, m => `${m[1]} ${tr(m[2])}`]
    ];
    function tr(texto) {
      const s = clave(texto);
      if (!s || !/\p{L}/u.test(s)) return texto;
      const directo = buscar(s);
      if (directo) return directo;
      const porPartes = () => s.split(" · ").map(x => tr(x)).join(" · ");
      for (const [re, f] of REGLAS) {
        const m = s.match(re);
        const r = m && f(m);
        if (r) return r;
      }
      return s.includes(" · ") ? porPartes() : texto;
    }
    return tr;
  }

  /* Traduce lo que ya está en la página y todo lo que se dibuje después */
  const ATRIBUTOS = ["placeholder", "aria-label", "title", "alt"];
  function aplicar(tr) {
    const texto = n => {
      if (n.parentElement?.closest("script, style, textarea, [translate=no]")) return;
      const v = n.nodeValue, s = v.trim(); if (!s) return;
      const r = tr(s);
      if (r !== s) n.nodeValue = v.match(/^\s*/)[0] + r + v.match(/\s*$/)[0];
    };
    const atributos = el => {
      if (el.closest("[translate=no]")) return;
      ATRIBUTOS.forEach(a => { const v = el.getAttribute(a); if (v) { const r = tr(v); if (r !== v) el.setAttribute(a, r); } });
    };
    const recorrer = raiz => {
      if (raiz.nodeType === 3) { texto(raiz); return; }
      if (raiz.nodeType !== 1) return;
      atributos(raiz);
      raiz.querySelectorAll(ATRIBUTOS.map(a => `[${a}]`).join(",")).forEach(atributos);
      const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
      const lista = []; while (w.nextNode()) lista.push(w.currentNode);
      lista.forEach(texto);
    };
    const obs = new MutationObserver(cambios => {
      cambios.forEach(c => c.type === "childList" ? c.addedNodes.forEach(recorrer) : texto(c.target));
      obs.takeRecords(); // lo que acabamos de escribir ya está en inglés
    });
    recorrer(document.body);
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => { obs.disconnect(); };
  }

  return { FIJOS, traductor, aplicar };
})();
