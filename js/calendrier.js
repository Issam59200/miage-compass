// Page Calendrier : charge data/candidatures.json, affiche le tableau
// et applique les filtres (niveau, voie, ville, recherche, ouvert maintenant).
// Sur mobile, le CSS transforme chaque ligne du tableau en carte.

(function () {
  const URL_DONNEES = "../data/candidatures.json";

  const formulaire = document.querySelector("#filtres");
  const corps = document.querySelector("#lignes-calendrier");
  const resultats = document.querySelector("#resultats");
  const choixVille = document.querySelector("#filtre-ville");

  let candidatures = [];

  // Texte traduit (voir js/i18n.js), avec remplacement de {n}
  function t(cle, valeurs) {
    let texte = window.i18n ? window.i18n.t(cle) : cle;
    if (valeurs) {
      Object.entries(valeurs).forEach(([nom, valeur]) => {
        texte = texte.replace("{" + nom + "}", valeur);
      });
    }
    return texte;
  }

  function langue() {
    return window.i18n ? window.i18n.langue : "fr";
  }

  // "2027-02-17" -> "17/02/2027" (FR) ou "17 Feb 2027" (EN)
  function formaterDate(iso) {
    if (!iso) return null;
    const [annee, mois, jour] = iso.split("-").map(Number);
    const date = new Date(annee, mois - 1, jour);
    const options = langue() === "fr"
      ? { day: "2-digit", month: "2-digit", year: "numeric" }
      : { day: "numeric", month: "short", year: "numeric" };
    return date.toLocaleDateString(langue() === "fr" ? "fr-FR" : "en-GB", options);
  }

  function aujourdhui() {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  }

  function estOuvert(ligne) {
    const jour = aujourdhui();
    return Boolean(ligne.ouverture && ligne.cloture && ligne.ouverture <= jour && jour <= ligne.cloture);
  }

  // Comparaison sans accents ni majuscules, pour la recherche
  function normaliser(texte) {
    return texte.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }

  function remplirVilles() {
    const villes = [...new Set(candidatures.map((ligne) => ligne.ville))].sort((a, b) => a.localeCompare(b, "fr"));
    villes.forEach((ville) => {
      const option = document.createElement("option");
      option.value = ville;
      option.textContent = ville;
      choixVille.appendChild(option);
    });
  }

  function lignesFiltrees() {
    const filtres = new FormData(formulaire);
    const recherche = normaliser(filtres.get("recherche") || "");

    return candidatures.filter((ligne) => {
      if (filtres.get("niveau") && ligne.niveau !== filtres.get("niveau")) return false;
      if (filtres.get("voie") && ligne.voie !== filtres.get("voie")) return false;
      if (filtres.get("ville") && ligne.ville !== filtres.get("ville")) return false;
      if (filtres.get("ouvert") && !estOuvert(ligne)) return false;
      if (recherche) {
        const texte = normaliser([ligne.miage, ligne.universite, ligne.ville].join(" "));
        if (!texte.includes(recherche)) return false;
      }
      return true;
    });
  }

  // Crée une cellule avec son intitulé de colonne (utilisé en version mobile)
  function cellule(cleColonne, contenu) {
    const td = document.createElement("td");
    td.dataset.colonne = t(cleColonne);
    if (contenu instanceof Node) td.appendChild(contenu);
    else td.textContent = contenu;
    return td;
  }

  function celluleDate(cleColonne, iso) {
    const texte = formaterDate(iso);
    const td = cellule(cleColonne, texte || t("calendrier.a_venir"));
    if (!texte) td.classList.add("date-inconnue");
    return td;
  }

  function afficher() {
    const lignes = lignesFiltrees();
    corps.replaceChildren();

    if (lignes.length === 0) resultats.textContent = t("calendrier.resultat_zero");
    else if (lignes.length === 1) resultats.textContent = t("calendrier.resultat_un");
    else resultats.textContent = t("calendrier.resultats", { n: lignes.length });

    if (lignes.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 7;
      td.className = "aucun-resultat";
      td.textContent = t("calendrier.aucun");
      tr.appendChild(td);
      corps.appendChild(tr);
      return;
    }

    lignes.forEach((ligne) => {
      const tr = document.createElement("tr");

      // Nom de la MIAGE, avec l'université en dessous
      const nom = document.createElement("div");
      const titre = document.createElement("strong");
      titre.textContent = ligne.miage;
      const universite = document.createElement("span");
      universite.className = "universite";
      universite.textContent = ligne.universite + " · " + ligne.ville;
      nom.append(titre, universite);
      const tdNom = cellule("calendrier.col_miage", nom);
      tdNom.classList.add("cellule-miage");

      // Voie, avec le CFA s'il est connu
      const voie = document.createElement("span");
      voie.textContent = t("calendrier." + ligne.voie);
      if (ligne.cfa) {
        const cfa = document.createElement("span");
        cfa.className = "cfa";
        cfa.textContent = ligne.cfa;
        voie.append(document.createElement("br"), cfa);
      }

      // Lien officiel, ouvert dans un nouvel onglet
      const lien = document.createElement("a");
      lien.href = ligne.lien_officiel;
      lien.target = "_blank";
      lien.rel = "noopener";
      lien.textContent = t("calendrier.site");
      const nouvelOnglet = document.createElement("span");
      nouvelOnglet.className = "visuellement-cache";
      nouvelOnglet.textContent = " " + t("calendrier.nouvel_onglet") + " (" + ligne.miage + ")";
      lien.appendChild(nouvelOnglet);

      // Badge « vérifié le … » avec la source en dessous
      const verifie = document.createElement("div");
      const badge = document.createElement("span");
      badge.className = "badge-verifie";
      badge.textContent = t("calendrier.verifie_le", { date: formaterDate(ligne.date_verification) });
      const source = document.createElement("span");
      source.className = "source";
      source.textContent = ligne.source;
      verifie.append(badge, source);

      tr.append(
        tdNom,
        cellule("calendrier.col_niveau", ligne.niveau),
        cellule("calendrier.col_voie", voie),
        celluleDate("calendrier.col_ouverture", ligne.ouverture),
        celluleDate("calendrier.col_cloture", ligne.cloture),
        cellule("calendrier.col_lien", lien),
        cellule("calendrier.col_verifie", verifie)
      );
      corps.appendChild(tr);
    });
  }

  function afficherErreur() {
    corps.replaceChildren();
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.className = "aucun-resultat";
    const message = t("calendrier.erreur");
    // Si même les traductions manquent (page ouverte sans serveur), message en français
    td.textContent = message === "calendrier.erreur"
      ? "Les données n'ont pas pu être chargées. Ouvrez le site avec un serveur (voir README)."
      : message;
    tr.appendChild(td);
    corps.appendChild(tr);
  }

  async function demarrer() {
    // On attend les traductions avant le premier affichage
    if (window.i18n) await window.i18n.pret;

    try {
      const reponse = await fetch(URL_DONNEES);
      if (!reponse.ok) throw new Error(reponse.status);
      candidatures = await reponse.json();
    } catch (erreur) {
      afficherErreur();
      return;
    }

    candidatures.sort((a, b) =>
      a.miage.localeCompare(b.miage, "fr") || a.niveau.localeCompare(b.niveau) || a.voie.localeCompare(b.voie)
    );

    remplirVilles();
    afficher();

    formulaire.addEventListener("input", afficher);
    formulaire.addEventListener("submit", (evenement) => evenement.preventDefault());
    document.addEventListener("langue-changee", afficher);
  }

  if (formulaire && corps) demarrer();
})();
