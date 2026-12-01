// Traduction de l'interface en français ou en anglais.
//
// Principe :
// - Le texte français est écrit directement dans le HTML (le site marche
//   donc même si ce script ne se charge pas).
// - Chaque texte à traduire porte un attribut data-i18n="section.cle",
//   qui renvoie à une clé des fichiers i18n/fr.json et i18n/en.json.
// - data-i18n-label="section.cle" traduit l'attribut aria-label.
// - Le choix de langue est gardé dans le navigateur (localStorage).
// - Les pages longues (guide, FAQ) ont un fichier par langue : le lien
//   vers la version anglaise est donné par data-href-en.

(function () {
  const LANGUES = ["fr", "en"];
  const CLE_STOCKAGE = "miage-compass-langue";

  // Dossier i18n/, retrouvé à partir de l'adresse de ce script (js/i18n.js)
  const script = document.currentScript;
  const dossierI18n = new URL("../i18n/", script.src);

  const racine = document.documentElement;
  // Une page écrite dans une seule langue (ex. guide-en.html) l'impose
  const langueFixe = racine.dataset.langueFixe || null;

  let langue = langueFixe || localStorage.getItem(CLE_STOCKAGE) || "fr";
  if (!LANGUES.includes(langue)) langue = "fr";
  // Arriver sur une page anglaise (ex. par un lien partagé) choisit l'anglais
  if (langueFixe) localStorage.setItem(CLE_STOCKAGE, langueFixe);

  let textes = {};
  const fichiers = {};

  function chargerFichier(code) {
    if (!fichiers[code]) {
      fichiers[code] = fetch(new URL(code + ".json", dossierI18n)).then((reponse) => {
        if (!reponse.ok) throw new Error("Traductions introuvables : " + code);
        return reponse.json();
      });
    }
    return fichiers[code];
  }

  // Cherche "section.cle" dans l'objet des traductions
  function t(cle) {
    const valeur = cle.split(".").reduce((objet, partie) => (objet ? objet[partie] : undefined), textes);
    return typeof valeur === "string" ? valeur : cle;
  }

  function appliquer() {
    racine.lang = langue;

    document.querySelectorAll("[data-i18n]").forEach((element) => {
      element.textContent = t(element.dataset.i18n);
    });

    document.querySelectorAll("[data-i18n-label]").forEach((element) => {
      element.setAttribute("aria-label", t(element.dataset.i18nLabel));
    });

    // Liens vers les pages qui ont une version anglaise séparée
    document.querySelectorAll("[data-href-en]").forEach((lien) => {
      if (!lien.dataset.hrefFr) lien.dataset.hrefFr = lien.getAttribute("href");
      lien.setAttribute("href", langue === "en" ? lien.dataset.hrefEn : lien.dataset.hrefFr);
    });

    const bouton = document.querySelector(".langue-bouton");
    if (bouton) bouton.lang = langue === "fr" ? "en" : "fr";

    document.dispatchEvent(new CustomEvent("langue-changee", { detail: { langue } }));
  }

  async function changerLangue(nouvelle) {
    // Sur une page écrite dans une seule langue, on va vers l'autre fichier
    const autreVersion = racine.dataset["version" + nouvelle.charAt(0).toUpperCase() + nouvelle.slice(1)];
    localStorage.setItem(CLE_STOCKAGE, nouvelle);
    if (autreVersion) {
      window.location.href = autreVersion;
      return;
    }

    try {
      textes = await chargerFichier(nouvelle);
      langue = nouvelle;
      appliquer();
    } catch (erreur) {
      // Sans les fichiers de traduction (ex. page ouverte sans serveur),
      // on garde simplement le texte déjà affiché.
      console.warn(erreur.message);
    }
  }

  // Une page française ouverte alors que l'anglais est choisi :
  // si elle a une version anglaise séparée, on y va directement.
  if (!langueFixe && langue === "en" && racine.dataset.versionEn) {
    window.location.replace(racine.dataset.versionEn);
    return;
  }

  // Fonctions utilisées par les autres scripts (menu, calendrier…)
  const pret = chargerFichier(langue)
    .then((donnees) => {
      textes = donnees;
      appliquer();
    })
    .catch((erreur) => console.warn(erreur.message));

  window.i18n = {
    get langue() {
      return langue;
    },
    t,
    pret,
    changerLangue,
  };

  document.addEventListener("DOMContentLoaded", () => {
    const bouton = document.querySelector(".langue-bouton");
    if (bouton) {
      bouton.addEventListener("click", () => changerLangue(langue === "fr" ? "en" : "fr"));
    }
  });
})();
