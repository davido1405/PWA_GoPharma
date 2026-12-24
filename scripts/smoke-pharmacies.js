/* Test de fumée : page annuaire des pharmacies (filtres et liste d'assurances). */
const { VirtualConsole } = require('jsdom');
const { chargerPage } = require('./charger-page');

const ASSURANCES = [
  { id_assurance: 1, nom_assurance: 'AXA Côte d\'Ivoire' },
  { id_assurance: 2, nom_assurance: 'CNPS' },
  { id_assurance: 3, nom_assurance: 'NSIA Assurances' },
  { id_assurance: 4, nom_assurance: 'Aucune assurance' },
];

const PHARMACIE = {
  code_pharmacie: 'PHARM-TEST-00001',
  nom_pharmacie: 'Pharmacie du Plateau',
  adresse_fournit: 'Cocody, Angré',
  nom_ville: 'Abidjan',
  horaire_semaine: '08:00-20:00',
  statut_garde: 0,
  libelle_statut: 'Actif',
  assurance_acceptees: null,
  assurances_acceptees: 'AXA Côte d\'Ivoire, Assurance locale',
  latitude: 5.3,
  longitude: -4,
};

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
        if (cible.includes('/pharmacie/rechercher')) return reponse([PHARMACIE]);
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
  const options = (sel) => Array.from(w.document.querySelectorAll(sel)).map((o) => o.textContent.trim());
  const controles = [];
  const verifier = (libelle, ok, detail = '') => controles.push({ libelle, ok, detail });

  try {
    await attendre(() => w.document.querySelectorAll('#pharmacies-list article').length === 1);
    await attendre(() => options('#filtre-assurance option').length >= 5);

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

    const select = $('#filtre-assurance');
    select.value = 'NSIA Assurances';
    select.dispatchEvent(new w.Event('change', { bubbles: true }));
    verifier('Assurance sans pharmacie : état vide propre',
      w.document.querySelectorAll('#pharmacies-list article').length === 0 &&
      /Aucune pharmacie trouvée/.test($('#pharmacies-list').textContent),
      $('#pharmacies-list').textContent.trim().slice(0, 80));

    select.value = 'AXA Côte d\'Ivoire';
    select.dispatchEvent(new w.Event('change', { bubbles: true }));
    verifier('Assurance acceptée : filtre la liste correctement',
      w.document.querySelectorAll('#pharmacies-list article').length === 1,
      String(w.document.querySelectorAll('#pharmacies-list article').length));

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
