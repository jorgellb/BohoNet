export default {
  name: "Boho Chic",
  url: "https://boho-chic.net",
  lang: "es",
  locale: "es_ES",
  tagline: "Moda y hogar con alma nómada",
  description:
    "Guías de estilo boho chic para vestir y decorar: prendas, accesorios, colores, materiales naturales, macramé y plantas, explicados con calma y detalle.",
  editorial: "Redacción Boho Chic",
  themeColor: "#2B1E3F",
  env: process.env.ELEVENTY_ENV || "development",
  categories: {
    moda: {
      label: "Moda",
      url: "/moda/",
      motif: "vestido",
      title: "Moda boho chic: guías para vestir con estilo bohemio",
      description:
        "Prendas esenciales, vestidos, accesorios y joyas boho chic. Aprende a combinar el estilo bohemio en cada estación y ocasión, de diario a una boda.",
    },
    hogar: {
      label: "Hogar",
      url: "/hogar/",
      motif: "sillon",
      title: "Decoración boho chic: ideas para tu hogar bohemio",
      description:
        "Ideas de decoración boho chic para salón, dormitorio y terraza: colores, materiales naturales, plantas y proyectos de macramé hechos a mano.",
    },
  },
  nav: [
    { label: "Moda", url: "/moda/" },
    { label: "Hogar", url: "/hogar/" },
    { label: "Glosario", url: "/glosario/" },
    { label: "Nosotros", url: "/sobre/" },
  ],
  // Paleta compartida por CSS (variables), ilustraciones y tarjetas OG.
  palette: {
    ink: "#2B1E3F",
    plum: "#6B2D52",
    saffron: "#E3A23B",
    sage: "#8FA184",
    rose: "#E9BFAE",
    linen: "#F6E9E1",
    turq: "#3F8F8A",
    madder: "#B5473A",
  },
};
