import { defineShop } from "../types";

// Real, from their online menu and Instagram: address, WhatsApp, pickup hours, prices, flavours and how many
// flavours each size takes. Examples to confirm with them: the delivery fee, the 8 flavours of the 2 kg promo and
// the flavour groups. The photos are theirs, upscaled; the logo and the pictures of the submarino, affogato and empty cones are drawings.
// Friday and Saturday close at 1:00; the demo stops taking times at midnight.
export default defineShop({
  name: "Heladería Los Amores",
  shortName: "Los Amores",
  kind: "Helados artesanales",
  tagline: "Helados artesanales en Neuquén",
  description: "Helados artesanales en Neuquén, con opciones sin TACC, veganas y diet. Elegí tus gustos, pagá con Mercado Pago y pedí delivery o retiro.",

  address: "Presidente Arturo Illia 44",
  neighborhood: "Neuquén",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Helader%C3%ADa+Los+Amores+Illia+44+Neuqu%C3%A9n",
  whatsapp: "5492995710666",
  instagram: "https://www.instagram.com/losamores.neuquen/",

  logo: "/shops/los-amores/logo.svg",
  cover: "/shops/los-amores/cover.jpg",
  coverAlt: "Un kilo de helado de cuatro gustos sobre una mesa de Los Amores",

  theme: {
    brand: "#6b3216",
    brandInk: "#46190a",
    blush: "#fbe5d6",
    cream: "#fff8f2",
    ink: "#331509",
    muted: "#80604f",
    line: "#f0dccd",
  },

  hours: {
    lunes: [18, 24],
    martes: [18, 24],
    miercoles: [18, 24],
    jueves: [18, 24],
    viernes: [19, 24],
    sabado: [19, 24],
    domingo: [18, 24],
  },

  home: {
    title: ["Helado artesanal para ", "enamorarte", "."],
    intro: "Elegí tus gustos, pagá con Mercado Pago y recibilo en casa o retiralo en Illia 44. Con opciones sin TACC, veganas y diet.",
    upright: true,
    featured: ["Helado", "Torta Frutos del Bosque", "Batido de crema", "Café con leche"],
  },

  orders: {
    item: { one: "producto", other: "productos", feminine: false },
    title: "Pedí tu helado",
    leadTimeHours: 0,
    payment: "mercadopago",
    referencePrefix: "AMORES",
    cta: "Pedir helado",
    notesPlaceholder: "Ej: tocar el timbre 2B, sumar cucharitas…",
  },

  delivery: {
    fee: 2500,
    sampleAreaCode: "299",
    sampleStreets: ["Av. Argentina", "Belgrano", "Alberdi", "Roca", "Rivadavia", "San Martín", "Mitre", "Santa Fe"],
  },

  flavorLists: {
    clasicos: [
      {
        name: "Chocolates",
        flavors: ["Cabsha", "Chocolate", "Chocolate Amargo", "Chocolate Blanco", "Chocolate Los Amores", "Chocolate con Almendras", "Chocolate Dos Corazones", "Chocolate Dubai", "Chocolate Kinder", "Chocolate Suizo", "Ferrero Rocher", "Marroc", "Nute Amore"],
      },
      {
        name: "Dulce de leche",
        flavors: ["Dulce de Leche", "Dulce de Leche Granizado", "Dulce de Leche Los Amores", "Dulce de Leche con Nuez", "Dulce de Leche Gourmet", "Dulce de Leche Patagónico", "Súper Dulce de Leche", "Coco con Dulce de Leche"],
      },
      {
        name: "Cremas",
        flavors: ["Vainilla", "Banana Split", "Cereza a la Crema", "Cookies and Cream", "Crema Irlandesa", "Crema Rusa", "Flan con Caramelo", "Lemon Pie", "Mantecol", "Mascarpone con Frutos Rojos", "Pistacho", "Sambayón", "Sambayón Los Amores", "Tiramisú", "Tramontana"],
      },
      {
        name: "Frutales",
        flavors: ["Frambuesa", "Fra Amore", "Frutilla a la Crema", "Frutilla a la Reina", "Frutos del Bosque", "Mousse de Limón", "Mousse de Manzana", "Mousse de Maracuyá", "Yogurth Griego con Frutilla"],
      },
      {
        name: "Veganos",
        flavors: ["Chocolate (Vegano)", "Ananá (Vegano)", "Durazno (Vegano)", "Frambuesa (Vegano)", "Frutilla al Agua (Vegano)", "Limón (Vegano)", "Mix de Frutas (Vegano)"],
      },
      { name: "Diet", flavors: ["Chocolate (Diet)", "Dulce de Leche (Diet)", "Frutilla (Diet)"] },
    ],
    sinTacc: [
      { name: "Chocolates", flavors: ["Chocolate", "Chocolate Amargo", "Chocolate Blanco", "Chocolate Los Amores", "Ferrero Rocher", "Marroc", "Bananita Dolca"] },
      { name: "Dulce de leche", flavors: ["Dulce de Leche", "Dulce de Leche Granizado", "Dulce de Leche Los Amores"] },
      { name: "Cremas", flavors: ["Vainilla", "Banana Split", "Cereza a la Crema", "Crema Americana", "Crema del Cielo", "Flan con Caramelo", "Granizado", "Menta Granizada", "Pistacho", "Sambayón"] },
      { name: "Frutales", flavors: ["Ananá", "Durazno", "Frutilla", "Frutilla a la Crema", "Frutos del Bosque", "Limón", "Mix de Frutas", "Mousse de Limón"] },
      { name: "Diet", flavors: ["Dulce de Leche (Diet)", "Frutilla (Diet)"] },
    ],
  },

  admin: true,

  // Pitch page at /demo: the video (unlisted on YouTube) and the links to try the store and the panel.
  demo: { youtubeId: "VPE9kCwh07A" },
});
