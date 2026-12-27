/* Test de fumée : page annuaire des pharmacies (filtres ville et assurances). */
const { VirtualConsole } = require('jsdom');
const { chargerPage } = require('./charger-page');

const ASSURANCES = [
  { id_assurance: 1, nom_assurance: 'AXA Côte d\'Ivoire' },
  { id_assurance: 2, nom_assurance: 'CNPS' },
  { id_assurance: 3, nom_assurance: 'NSIA Assurances' },
  { id_assurance: 4, nom_assurance: 'Aucune assurance' },
];

const PHARMACIES = [
  {
    code_pharmacie: 'PHARM-TEST-00001',
    nom_pharmacie: 'Pharmacie du Plateau',
    adresse_fournit: 'Cocody, Angré',
    nom_ville: 'Abidjan',
    horaire_semaine: '08:00-20:00',
    statut_garde: 0,
    libelle_statut: 'Actif',
    assurances_acceptees: 'AXA Côte d\'Ivoire, Assurance locale',
    latitude: 5.3,
    longitude: -4,
  },
  {
    code_pharmacie: 'PHARM-TEST-00002',
    nom_pharmacie: 'Pharmacie de Bouaké',
    adresse_fournit: 'Avenue Houphouët-Boigny',
    nom_ville: 'Bouaké',
    horaire_semaine: '08:00-19:00',
    statut_garde: 0,
    libelle_statut: 'Actif',
    assurances_acceptees: 'CNPS',
    latitude: 7.69,
    longitude: -5.03,
  },
];

function reponse(data) {
  return {
    ok: true,
    status: 200,
    headers: { get: () => null },
    text: async () => JSON.stringify({ success: true, data }),
  };
}

const virtualConsole = new VirtualConsole();
const erreurs = [];
const appelsApi = [];
virtualConsole.on('jsdomError', (e) => erreurs.push(`jsdomError: ${e.message}`));
virtualConsole.on('error', (...args) => erreurs.push(`console.error: ${args.join(' ')}`));

function attendre(condition, timeout = 20000) {
  const debut = Date.now();
  return new Promise((resolve, reject) => {
    const tic = () => {
      let resultat = false;
      try {
        resultat = condition();
      } catch (e) {
        return reject(e);
      }
      if (resultat) return resolve();
      if (Date.now() - debut > timeout) return reject(new Error('délai dépassé'));
      setTimeout(tic, 40);
    };
    tic();
  });
}

(async () => {
  const dom = await chargerPage('pharmacies.php', {
    virtualConsole,
    beforeParse(window) {
      window.fetch = async (url) => {
        const cible = typeof url === 'string' ? url : url.toString();
        appelsApi.push(cible);
        if (cible.includes('/pharmacie/rechercher')) {
          const parametres = new URL(cible).searchParams;
          const terme = (parametres.get('terme_saisi') || '').toLowerCase();
          const resultats = terme
            ? PHARMACIES.filter((p) =>
                `${p.nom_pharmacie} ${p.adresse_fournit} ${p.nom_ville} ${p.assurances_acceptees}`
                  .toLowerCase().includes(terme))
            : PHARMACIES;
          return reponse(resultats);
        }
        if (cible.includes('/assurance')) return reponse(ASSURANCES);
        return {
          ok: false,
          status: 404,
          headers: { get: () => null },
          text: async () => JSON.stringify({ success: false, message: 'route inconnue' }),
        };
      };
    },
  });

  const w = dom.window;
  const $ = (sel) => w.document.querySelector(sel);
  const nb = (sel) => w.document.querySelectorAll(sel).length;
  const options = (sel) => Array.from(w.document.querySelectorAll(sel)).map((o) => o.textContent.trim());
  const controles = [];
  const verifier = (libelle, ok, detail = '') => controles.push({ libelle, ok, detail });

  try {
    await attendre(() => nb('#pharmacies-list article') === PHARMACIES.length);
    await attendre(() => options('#filtre-assurance option').length >= 5);

    verifier('Badge mobile à jour',
      /Installable sur mobile et ordinateur/i.test(w.document.body.textContent) &&
      !/bientôt disponible/i.test(w.document.body.textContent));

    const assurancesAffichees = options('#filtre-assurance option');
    verifier('Liste des assurances de référence chargée',
      appelsApi.some((u) => u.includes('/assurance')), appelsApi.join(' | '));
    verifier('Toutes les assurances actives sont proposées dans le filtre',
      ['Toutes les assurances', 'AXA Côte d\'Ivoire', 'CNPS', 'NSIA Assurances', 'Assurance locale']
        .every((nom) => assurancesAffichees.includes(nom)),
      assurancesAffichees.join(', '));
    verifier('« Aucune assurance » exclue du filtre',
      !assurancesAffichees.some((nom) => nom.toLowerCase() === 'aucune assurance'),
      assurancesAffichees.join(', '));

    const selectAssurance = $('#filtre-assurance');
    selectAssurance.value = 'NSIA Assurances';
    selectAssurance.dispatchEvent(new w.Event('change', { bubbles: true }));
    verifier('Assurance sans pharmacie : état vide propre',
      nb('#pharmacies-list article') === 0 &&
      /Aucune pharmacie trouvée/.test($('#pharmacies-list').textContent),
      $('#pharmacies-list').textContent.trim().slice(0, 80));

    selectAssurance.value = 'AXA Côte d\'Ivoire';
    selectAssurance.dispatchEvent(new w.Event('change', { bubbles: true }));
    verifier('Assurance acceptée : filtre la liste correctement',
      nb('#pharmacies-list article') === 1,
      String(nb('#pharmacies-list article')));

    selectAssurance.value = '';
    selectAssurance.dispatchEvent(new w.Event('change', { bubbles: true }));

    const selectVille = $('#filtre-ville');
    const villesInitiales = options('#filtre-ville option');
    verifier('Toutes les villes des pharmacies sont proposées',
      ['Toutes les villes', 'Abidjan', 'Bouaké'].every((nom) => villesInitiales.includes(nom)),
      villesInitiales.join(', '));

    selectVille.value = 'Bouaké';
    selectVille.dispatchEvent(new w.Event('change', { bubbles: true }));
    verifier('Filtre ville : seules les pharmacies de la ville s\'affichent',
      nb('#pharmacies-list article') === 1 &&
      $('#pharmacies-list article').textContent.includes('Pharmacie de Bouaké'),
      $('#pharmacies-list').textContent.trim().slice(0, 80));

    const champRecherche = $('#pharmacies-search');
    champRecherche.value = 'Plateau';
    champRecherche.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await attendre(() => appelsApi.some((u) => u.includes('terme_saisi=Plateau')));
    await attendre(() => nb('#pharmacies-list .skeleton') === 0);

    const villesApresRecherche = options('#filtre-ville option');
    verifier('Les villes restent toutes proposées après une recherche',
      ['Toutes les villes', 'Abidjan', 'Bouaké'].every((nom) => villesApresRecherche.includes(nom)),
      villesApresRecherche.join(', '));
    verifier('La ville sélectionnée est conservée après une recherche',
      selectVille.value === 'Bouaké', selectVille.value);
    verifier('Recherche + ville sans résultat : état vide propre',
      nb('#pharmacies-list article') === 0 &&
      /Aucune pharmacie trouvée/.test($('#pharmacies-list').textContent),
      $('#pharmacies-list').textContent.trim().slice(0, 80));

    $('#pharmacies-reset').click();
    await attendre(() => nb('#pharmacies-list article') === PHARMACIES.length);
    verifier('Réinitialiser restaure la liste et les villes',
      nb('#pharmacies-list article') === PHARMACIES.length &&
      options('#filtre-ville option').includes('Bouaké'),
      String(nb('#pharmacies-list article')));

    verifier('Aucune erreur JS', erreurs.length === 0, erreurs.join(' | '));
  } catch (e) {
    verifier('Exécution', false, e.message);
  }

  const ko = controles.filter((c) => !c.ok);
  controles.forEach((c) => console.log(`${c.ok ? 'OK  ' : 'ECHEC'} ${c.libelle}${c.detail ? ` [${c.detail}]` : ''}`));
  console.log(`\n${controles.length - ko.length}/${controles.length} contrôles réussis`);
  w.close();
  process.exit(ko.length ? 1 : 0);
})();
