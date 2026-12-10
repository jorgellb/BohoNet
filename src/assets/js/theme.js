// Se carga en <head> sin defer para aplicar el tema antes de pintar (sin parpadeo).
(function () {
  try {
    var saved = localStorage.getItem("boho-theme");
    var night = saved ? saved === "night" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.setAttribute("data-theme", night ? "night" : "day");
  } catch (e) {}
})();
