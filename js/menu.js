// Ouvre et ferme le menu sur mobile.
// Sans JavaScript, le menu reste affiché : le CSS ne le cache
// que si la classe "js" est présente sur <html>.
document.documentElement.classList.add("js");

const boutonMenu = document.querySelector(".menu-bouton");
const menu = document.querySelector("#menu-principal");

// Texte du bouton dans la langue choisie (voir js/i18n.js)
function libelleMenu(ouvert) {
  const cle = ouvert ? "commun.menu_fermer" : "commun.menu_ouvrir";
  const traduit = window.i18n ? window.i18n.t(cle) : cle;
  if (traduit !== cle) return traduit;
  return ouvert ? "Fermer le menu" : "Ouvrir le menu";
}

function ouvrirMenu(ouvrir) {
  boutonMenu.setAttribute("aria-expanded", String(ouvrir));
  boutonMenu.setAttribute("aria-label", libelleMenu(ouvrir));
  menu.classList.toggle("ouvert", ouvrir);
}

if (boutonMenu && menu) {
  boutonMenu.addEventListener("click", () => {
    const ouvert = boutonMenu.getAttribute("aria-expanded") === "true";
    ouvrirMenu(!ouvert);
  });

  // Touche Échap : ferme le menu et remet le focus sur le bouton
  document.addEventListener("keydown", (evenement) => {
    if (evenement.key === "Escape" && menu.classList.contains("ouvert")) {
      ouvrirMenu(false);
      boutonMenu.focus();
    }
  });

  // Quand la langue change, on remet le bon texte sur le bouton
  document.addEventListener("langue-changee", () => {
    boutonMenu.setAttribute("aria-label", libelleMenu(menu.classList.contains("ouvert")));
  });
}
