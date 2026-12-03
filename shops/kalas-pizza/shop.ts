import { defineShop } from "../types";

export default defineShop({
  name: "Kalas Pizza",
  shortName: "Kalas",
  kind: "Pizzería",
  tagline: "Pizzas al horno en Funes",
  description: "Pizzas redondas y cuadradas al horno en Funes. Pedís online, pagás con Mercado Pago y retirás por la vereda en Catamarca y Castelli.",

  // Real from their Instagram: the address, the hours, the WhatsApp number (their flyer) and the handle. The menu, the prices,
  // the photos (free stock photos, credited at /creditos) and the logo are placeholders for the demo: replace them with theirs.
  address: "Catamarca y Castelli",
  neighborhood: "Funes",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Kalas+Pizza+Catamarca+y+Castelli+Funes",
  whatsapp: "5493413568848",
  instagram: "https://www.instagram.com/kalas_pizza_",

  logo: "/shops/kalas-pizza/logo.svg",
  cover: "/shops/kalas-pizza/cover.jpg",
  coverAlt: "Pizza de verduras vista desde arriba",

  // Navy from their logo and flyer, on paper white.
  theme: {
    brand: "#3a3c8c",
    brandInk: "#2a2c6b",
    blush: "#e8e9f6",
    cream: "#faf8f3",
    ink: "#1b1c38",
    muted: "#65678a",
    line: "#e2e1ea",
  },

  // Miércoles y jueves de 18 a 23; viernes, sábado y domingo de 18 a 24 (their flyer).
  hours: {
    lunes: null,
    martes: null,
    miercoles: [18, 23],
    jueves: [18, 23],
    viernes: [18, 24],
    sabado: [18, 24],
    domingo: [18, 24],
  },

  home: {
    title: ["Pizza al horno para ", "llevar", "."],
    intro: "Pizzas redondas y cuadradas, recién salidas del horno. Pedís online, pagás con Mercado Pago y retirás por la vereda en Catamarca y Castelli.",
    upright: true,
    featured: ["Pizza Pepperoni", "Pizza Muzzarella", "Pizza Jamón crudo", "Cuadrada Muzzarella", "Pizza Rúcula y queso"],
  },

  orders: {
    item: { one: "pizza", other: "pizzas", feminine: true },
    title: "Pedí tu pizza",
    leadTimeHours: 1,
    payment: "mercadopago",
    referencePrefix: "KALAS",
    cta: "Pedir mi pizza",
    namePrefix: "Pizza ",
    sizeLegend: "Tamaño de la pizza",
    sizeNotes: { chica: "4 porciones", grande: "8 porciones" },
    notesPlaceholder: "Ej: sin aceitunas, cortada en 12…",
  },

  admin: true,

  // Pitch page at /demo: the video (unlisted on YouTube) and the links to try the store and the panel.
  demo: { youtubeId: "WTVOYx9pVhw" },
});
