/* Test de fumée : charge dashboard.php dans jsdom avec des données simulées. */
const { VirtualConsole } = require('jsdom');
const { chargerPage } = require('./charger-page');

const fixtures = {
  '/api/pharmacie/profilPharmacie': {
    code_pharmacie: 'PHARM-20260304-O9NH2',
    nom_pharmacie: 'Pharmacie test',
    photo_pharmacie: null,
    numeros_pharmacie: '0542157865',
    email_pharmacie: 'test.pharmacie@gmail.com',
    adresse_fournit: 'Cocody, Abidjan',
    nom_ville: 'Abidjan',
    libelle_statut: 'Actif',
    statut_garde: 1,
    derniere_maj_garde: '2026-03-29 18:19:46',
    horaire_semaine: '10:30 - 21:30',
    horaire_samedi: '08:30 - 15:30',
    horaire_dimanche: 'Fermée',
    assurances_acceptees: ['CNPS', 'NIMBA'],
  },
  '/api/assurance': [
    { id_assurance: 1, nom_assurance: 'CNPS' },
    { id_assurance: 2, nom_assurance: 'NIMBA' },
    { id_assurance: 3, nom_assurance: 'ALLIANCE' },
    { id_assurance: 4, nom_assurance: 'AXA ASSURANCE CI' },
    { id_assurance: 5, nom_assurance: 'SAAR' },
  ],
  '/api/pharmacie/modifierpharmacie': { success: true, message: 'ok' },
};

function reponse(data) {
  return {
    ok: true,
    status: 200,
    headers: { get: () => null },
    text: async () => JSON.stringify({ success: true, data }),
  };
}

const erreurs = [];
const appelsApi = [];
const virtualConsole = new VirtualConsole();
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
  const dom = await chargerPage('dashboard.php', {
    virtualConsole,
    beforeParse(window) {
      window.sessionStorage.setItem(
        'gopharma.pharmacie.session',
        JSON.stringify({
          jwt: 'jwt-test',
          codeUtilisateur: 'GERANT001',
          nomUtilisateur: 'Koné',
          prenomUtilisateur: 'Ibrahim',
          typeUtilisateur: 'Gestionnaire de pharmacie',
        })
      );

      window.Element.prototype.animate = function () {
        const anim = { onfinish: null, cancel() {} };
        setTimeout(() => anim.onfinish && anim.onfinish(), 0);
        return anim;
      };
      window.scrollTo = () => {};
      window.HTMLElement.prototype.scrollIntoView = () => {};
      window.URL.createObjectURL = () => 'blob:photo-test';

      window.fetch = async (url, init = {}) => {
        const cible = typeof url === 'string' ? url : url.toString();
        appelsApi.push({ url: cible, init });
        const cle = Object.keys(fixtures).find((k) => cible.includes(k));
        if (cle) return reponse(fixtures[cle]);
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
  const controles = [];
  const verifier = (libelle, ok, detail = '') => controles.push({ libelle, ok, detail });

  try {
    await attendre(() => $('#user-name').textContent.includes('Ibrahim'));
    verifier('Nom du gérant affiché', true);

    verifier('Nom pharmacie sur l’accueil', $('[data-field="pharmacie-nom"]').textContent === 'Pharmacie test', $('[data-field="pharmacie-nom"]').textContent);
    verifier('Statut garde', $('[data-field="garde-chip"]').textContent === 'De garde', $('[data-field="garde-chip"]').textContent);
    verifier('Cartes Annonces/Statistiques retirées', $('[data-stat="annonces"]') === null && $('[data-stat="vues"]') === null);
    verifier('Entrées Annonces/Statistiques retirées du menu', $('[data-nav="annonces"]') === null && $('[data-nav="statistiques"]') === null);
    verifier('Vues Annonces/Statistiques retirées', w.document.querySelector('[data-view="annonces"]') === null && w.document.querySelector('[data-view="statistiques"]') === null);
    verifier('Entrée Newsletter retirée du menu', $('[data-nav="newsletter"]') === null && $('[data-nav="abonnement"]') === null);
    verifier('Script charts.js non chargé', w.document.querySelector('script[src*="charts.js"]') === null);

    await attendre(() => nb('#assurances-list label') === 5);
    verifier('5 assurances listées', nb('#assurances-list label') === 5);
    verifier('2 assurances pré-cochées', nb('#assurances-list input:checked') === 2, String(nb('#assurances-list input:checked')));

    verifier('Horaire semaine renseigné', $('#h-sem-ouverture').value === '10:30' && $('#h-sem-fermeture').value === '21:30', `${$('#h-sem-ouverture').value}-${$('#h-sem-fermeture').value}`);
    verifier('Dimanche fermé', $('#ouvert-dimanche').checked === false);

    // ---- Fichier non image refusé côté client ----
    const fichierInvalide = new w.File(['du texte'], 'notes.txt', { type: 'text/plain' });
    Object.defineProperty($('#photo-input'), 'files', { value: [fichierInvalide], configurable: true });
    $('#photo-input').dispatchEvent(new w.Event('change', { bubbles: true }));
    verifier(
      'Photo non image refusée',
      !$('#photo-error').classList.contains('hidden') &&
        /JPEG, PNG ou WEBP/i.test($('#photo-error').textContent) &&
        $('#photo-upload').hidden === true &&
        $('#photo-preview').classList.contains('hidden'),
      $('#photo-error').textContent
    );

    // ---- Publication de la photo : doit passer en PUT ----
    const fichier = new w.File(['image'], 'photo.png', { type: 'image/png' });
    Object.defineProperty($('#photo-input'), 'files', { value: [fichier], configurable: true });
    $('#photo-input').dispatchEvent(new w.Event('change', { bubbles: true }));
    await attendre(() => $('#photo-upload').hidden === false);
    $('#photo-upload').dispatchEvent(new w.Event('click', { bubbles: true }));

    await attendre(() => appelsApi.some((a) => a.url.includes('/pharmacie/modifierpharmacie')));
    const appelPhoto = appelsApi.find((a) => a.url.includes('/pharmacie/modifierpharmacie'));
    verifier('Photo publiée via PUT (pas POST)', appelPhoto.init.method === 'PUT', String(appelPhoto.init.method));
    verifier(
      'Photo et code pharmacie transmis',
      appelPhoto.init.body instanceof w.FormData &&
        appelPhoto.init.body.get('code_pharmacie') === 'PHARM-20260304-O9NH2' &&
        Boolean(appelPhoto.init.body.get('photo')),
      appelPhoto.init.body instanceof w.FormData ? String(appelPhoto.init.body.get('code_pharmacie')) : 'corps non FormData'
    );
    await attendre(() => $('#photo-upload').hidden === true);
    verifier('Bouton de publication masqué après succès', $('#photo-upload').hidden === true);
    verifier('Blocs forfait/abonnés retirés', $('#stats-quotas') === null && $('#stats-verrouille') === null && $('#chart-abonnes') === null);
  } catch (e) {
    verifier('Exécution', false, e.message);
  }

  verifier('Aucune erreur JS', erreurs.length === 0, erreurs.join(' | '));

  const ko = controles.filter((c) => !c.ok);
  controles.forEach((c) => console.log(`${c.ok ? 'OK  ' : 'ECHEC'} ${c.libelle}${c.detail ? ` [${c.detail}]` : ''}`));
  console.log(`\n${controles.length - ko.length}/${controles.length} contrôles réussis`);
  w.close();
  process.exit(ko.length ? 1 : 0);
})();
