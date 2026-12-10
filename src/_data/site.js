export default {
  name: "Boho Chic",
  url: "https://boho-chic.net",
  themeColor: "#2B1E3F",
  env: process.env.ELEVENTY_ENV || "development",
  // Motivo ilustrado de cada sección.
  categoryMotifs: { fashion: "vestido", home: "sillon", styles: "flor", guide: "abanico" },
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
