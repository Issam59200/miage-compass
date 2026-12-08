// Page « Les MIAGE de France » : charge data/candidatures.json et affiche
// une carte par MIAGE, avec un filtre par ville. Le fichier a une ligne par MIAGE, niveau et voie :
// on regroupe donc les lignes qui ont le même nom de MIAGE.

(function () {
  const URL_DONNEES = "../data/candidatures.json";

  const liste = document.querySelector("#liste-miages");
  const formulaire = document.querySelector("#filtres-miages");
  const choixVille = document.querySelector("#filtre-ville-miage");
  const resultats = document.querySelector("#resultats-miages");

  let miages = [];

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

  // Une ligne par niveau et par voie -> une seule entrée par MIAGE
  function regrouper(candidatures) {
    const parNom = new Map();
    candidatures.forEach((ligne) => {
      if (!parNom.has(ligne.miage)) {
        parNom.set(ligne.miage, {
          nom: ligne.miage,
          universite: ligne.universite,
          ville: ligne.ville,
          lien: ligne.lien_officiel,
          niveaux: new Set(),
          voies: new Set(),
        });
      }
      const miage = parNom.get(ligne.miage);
      miage.niveaux.add(ligne.niveau);
      miage.voies.add(ligne.voie);
    });
    return [...parNom.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  }

  // Ligne « Niveaux : L3, M1 » (le deux-points est dans la traduction :
  // « Niveaux : » en français, « Levels: » en anglais)
  function ligneInfo(cleLibelle, valeurs) {
    const p = document.createElement("p");
    const libelle = document.createElement("span");
    libelle.className = "libelle";
    libelle.textContent = t(cleLibelle) + " ";
    p.append(libelle, valeurs.join(", "));
    return p;
  }

  function carte(miage) {
    const li = document.createElement("li");
    li.className = "carte-miage";

    const titre = document.createElement("h2");
    titre.textContent = miage.nom;

    const universite = document.createElement("p");
    universite.className = "universite";
    universite.textContent = miage.universite + " · " + miage.ville;

    const niveaux = [...miage.niveaux].sort();
    const voies = ["initiale", "alternance"]
      .filter((voie) => miage.voies.has(voie))
      .map((voie) => t("calendrier." + voie));

    const lien = document.createElement("a");
    lien.href = miage.lien;
    lien.target = "_blank";
    lien.rel = "noopener";
    lien.textContent = t("miages.site");
    const nouvelOnglet = document.createElement("span");
    nouvelOnglet.className = "visuellement-cache";
    nouvelOnglet.textContent = " " + t("calendrier.nouvel_onglet") + " (" + miage.nom + ")";
    lien.appendChild(nouvelOnglet);

    li.append(titre, universite, ligneInfo("miages.niveaux", niveaux), ligneInfo("miages.voies", voies), lien);
    return li;
  }

  // Une option par ville dans le menu « Ville », par ordre alphabétique
  function remplirVilles() {
    const villes = [...new Set(miages.map((miage) => miage.ville))].sort((a, b) => a.localeCompare(b, "fr"));
    villes.forEach((ville) => {
      const option = document.createElement("option");
      option.value = ville;
      option.textContent = ville;
      choixVille.appendChild(option);
    });
  }

  function afficher() {
    const ville = choixVille.value;
    const affichees = ville ? miages.filter((miage) => miage.ville === ville) : miages;

    // Compteur lu par les lecteurs d'écran (aria-live dans le HTML)
    if (affichees.length === 0) resultats.textContent = t("miages.resultat_zero");
    else if (affichees.length === 1) resultats.textContent = t("miages.resultat_un");
    else resultats.textContent = t("miages.resultats", { n: affichees.length });

    liste.replaceChildren(...affichees.map(carte));
  }

  function afficherErreur() {
    const li = document.createElement("li");
    const message = t("miages.erreur");
    // Si même les traductions manquent (page ouverte sans serveur), message en français
    li.textContent = message === "miages.erreur"
      ? "La liste n'a pas pu être chargée. Ouvrez le site avec un serveur (voir README)."
      : message;
    liste.replaceChildren(li);
  }

  async function demarrer() {
    // On attend les traductions avant le premier affichage
    if (window.i18n) await window.i18n.pret;

    try {
      const reponse = await fetch(URL_DONNEES);
      if (!reponse.ok) throw new Error(reponse.status);
      miages = regrouper(await reponse.json());
    } catch (erreur) {
      afficherErreur();
      return;
    }

    remplirVilles();
    afficher();

    formulaire.addEventListener("input", afficher);
    formulaire.addEventListener("submit", (evenement) => evenement.preventDefault());
    document.addEventListener("langue-changee", afficher);
  }

  if (liste && formulaire) demarrer();
})();
