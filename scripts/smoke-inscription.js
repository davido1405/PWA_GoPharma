/* Test de fumée : parcours d'inscription (3 étapes, validation, appels API). */
const { VirtualConsole } = require('jsdom');
const { chargerPage } = require('./charger-page');

function attendre(condition, timeout = 20000) {
  const debut = Date.now();
  return new Promise((resolve, reject) => {
    const tic = () => {
      let ok = false;
      try {
        ok = condition();
      } catch (e) {
        return reject(e);
      }
      if (ok) return resolve();
      if (Date.now() - debut > timeout) return reject(new Error('délai dépassé'));
      setTimeout(tic, 40);
    };
    tic();
  });
}

const ASSURANCES = [
  { id_assurance: 1, nom_assurance: 'CNPS' },
  { id_assurance: 2, nom_assurance: 'NIMBA' },
  { id_assurance: 3, nom_assurance: 'ALLIANCE' },
];

function reponseJson(payload, ok = true, status = 200) {
  return {
    ok,
    status,
    headers: { get: () => null },
    text: async () => JSON.stringify(payload),
  };
}

async function scenario() {
  const erreurs = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (e) => {
    if (/navigation/i.test(e.message)) return; // redirections de fin de parcours
    erreurs.push(e.message);
  });

  const appels = { inscription: null, pharmacie: null, navigue: null };

  const dom = await chargerPage('inscription.php', {
    virtualConsole,
    beforeParse(window) {
      window.Element.prototype.animate = function () {
        return { onfinish: null, cancel() {} };
      };
      window.scrollTo = () => {};
      window.HTMLElement.prototype.scrollIntoView = () => {};
      window.URL.createObjectURL = () => 'blob:photo-test';
      window.URL.revokeObjectURL = () => {};

      Object.defineProperty(window.navigator, 'geolocation', {
        configurable: true,
        value: {
          getCurrentPosition(ok) {
            setTimeout(() => ok({
              coords: { latitude: 5.360001, longitude: -4.000002 },
            }), 10);
          },
        },
      });

      window.addEventListener('unhandledrejection', () => {});

      const appelInitial = window.fetch;
      window.fetch = async (url, init = {}) => {
        const cible = typeof url === 'string' ? url : url.toString();

        if (cible.includes('/utilisateur/inscription')) {
          appels.inscription = JSON.parse(init.body);
          return reponseJson({
            success: true,
            data: {
              code_utilisateur: 'USER-TEST-00001',
              nom_utilisateur: 'KOUASSI',
              prenom_utilisateur: 'Aminata',
              numeros_utilisateur: '+2250701010101',
              type_utilisateur: appels.inscription.type_utilisateur,
              jwt_tokens: 'jwt-test',
            },
          });
        }

        if (cible.includes('/pharmacie/ajouterPharmacie')) {
          appels.pharmacie = init.body;
          return reponseJson({
            success: true,
            data: { code_pharmacie: 'PHARM-TEST-00001' },
          });
        }

        if (cible.includes('/assurance')) {
          return reponseJson({ success: true, data: ASSURANCES });
        }

        if (appelInitial && cible.includes('about:blank')) return appelInitial(url, init);

        return reponseJson({ success: false, message: 'route inconnue' }, false, 404);
      };
    },
  });

  const w = dom.window;
  const $ = (sel) => w.document.querySelector(sel);
  const visible = (sel) => !$(sel).classList.contains('hidden');
  const soumettre = () =>
    $('#inscription-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));

  const controles = [];
  const verifier = (libelle, ok, detail = '') => controles.push({ libelle, ok, detail });

  try {
    await attendre(() => $('#assurance').options.length > 1);
    verifier('Liste des assurances chargée', $('#assurance').options.length === ASSURANCES.length + 1);
    verifier('Case « gestionnaire » supprimée', $('#gestionnaire') === null);
    verifier(
      'Mention « réservé au gestionnaire de pharmacie »',
      /réservé au gestionnaire de pharmacie/i.test(w.document.body.textContent)
    );

    // Étape 1 : champs vides -> erreurs, aucun appel réseau.
    soumettre();
    await attendre(() => ! $('[data-error-for="nom"]').classList.contains('hidden'));
    verifier('Validation étape 1', appels.inscription === null);

    // Étape 1 : saisie valide -> passage à l'étape 2.
    $('#nom').value = 'KOUASSI';
    $('#prenom').value = 'Aminata';
    $('#numero').value = '0701010101';
    $('#ville').value = 'Abidjan';
    $('#adresse').value = 'Cocody, Angré 8e tranche';
    soumettre();
    await attendre(() => visible('[data-step="2"]'));
    verifier('Passage à l\'étape 2', visible('[data-step="2"]') && !visible('[data-step="1"]'));
    verifier('Étiquette de l\'étape 2',
      $('#step-subtitle').textContent.toLowerCase().includes('étape 2'),
      $('#step-subtitle').textContent);
    verifier('Bouton « plus tard » masqué avant l\'étape 3', $('#btn-plus-tard').hidden === true);

    // Étape 2 : confirmation PIN erronée.
    $('#pin').value = '123456';
    $('#pin-confirmation').value = '12345';
    soumettre();
    await attendre(() => ! $('[data-error-for="pin-confirmation"]').classList.contains('hidden'));
    verifier('Confirmation PIN contrôlée', appels.inscription === null);

    // Étape 2 : création du compte.
    $('#pin-confirmation').value = '123456';
    soumettre();
    await attendre(() => appels.inscription !== null);
    verifier('Numéro normalisé (+225)', appels.inscription.numeroUtilisateur === '+2250701010101',
      JSON.stringify(appels.inscription));
    verifier('Code PIN transmis', appels.inscription.codePinUtilisateur === '123456');
    verifier(
      'Type d\'utilisateur transmis (gestionnaire)',
      appels.inscription.type_utilisateur === 'Gestionnaire de pharmacie',
      String(appels.inscription.type_utilisateur)
    );

    await attendre(() => visible('[data-step="3"]'));
    verifier('Passage à l\'étape pharmacie', visible('[data-step="3"]'));
    verifier('Session enregistrée', w.sessionStorage.getItem('gopharma.pharmacie.session') !== null);
    verifier('Assurances proposées', $('#assurances-liste').querySelectorAll('input').length === ASSURANCES.length);
    verifier('Bouton « plus tard » proposé à l\'étape 3', $('#btn-plus-tard').hidden === false);
    verifier('Bouton « position actuelle » proposé', $('#btn-position') !== null);
    verifier(
      'Bouton principal « Créer ma pharmacie »',
      $('#btn-suivant [data-label]').textContent === 'Créer ma pharmacie',
      $('#btn-suivant [data-label]').textContent
    );

    // La position de l'appareil est récupérée automatiquement à l'étape 3.
    await attendre(() => $('#latitude').value === '5.360001' && $('#longitude').value === '-4.000002');
    verifier(
      'Position récupérée automatiquement',
      $('#latitude').value === '5.360001' && $('#longitude').value === '-4.000002',
      `${$('#latitude').value} / ${$('#longitude').value}`
    );
    verifier(
      'Lien de vérification Google Maps proposé',
      $('#lien-position').hidden === false &&
        String($('#lien-position').href).includes('5.36') &&
        String($('#lien-position').href).includes('-4'),
      String($('#lien-position').href)
    );

    // Étape 3 : champs obligatoires.
    soumettre();
    await attendre(() => ! $('[data-error-for="nom-pharmacie"]').classList.contains('hidden'));
    verifier('Validation étape 3', appels.pharmacie === null);

    $('#nom-pharmacie').value = 'Pharmacie des Palmiers';
    $('#numero-pharmacie').value = '0542157865';

    // Coordonnées incomplètes : la création doit être bloquée.
    $('#latitude').value = '5.359951';
    $('#longitude').value = '';
    soumettre();
    await attendre(() => ! $('[data-error-for="coordonnees"]').classList.contains('hidden'));
    verifier('Coordonnées partielles refusées', appels.pharmacie === null);

    // Position hors Côte d'Ivoire (océan) : refusée.
    $('#latitude').value = '-38';
    $('#longitude').value = '69';
    soumettre();
    await attendre(() => /Côte d'Ivoire/i.test($('[data-error-for="coordonnees"]').textContent));
    verifier(
      'Position hors Côte d\'Ivoire refusée',
      appels.pharmacie === null && /Côte d'Ivoire/i.test($('[data-error-for="coordonnees"]').textContent),
      $('[data-error-for="coordonnees"]').textContent
    );

    // Latitude et longitude inversées : refus explicite.
    $('#latitude').value = '-4.008256';
    $('#longitude').value = '5.359951';
    soumettre();
    await attendre(() => /invers/i.test($('[data-error-for="coordonnees"]').textContent));
    verifier(
      'Latitude et longitude inversées refusées',
      appels.pharmacie === null && /invers/i.test($('[data-error-for="coordonnees"]').textContent),
      $('[data-error-for="coordonnees"]').textContent
    );

    // Photo : format non accepté (SVG) refusé côté client, puis photo PNG valide.
    const photoInvalide = new w.File(['<svg></svg>'], 'logo.svg', { type: 'image/svg+xml' });
    Object.defineProperty($('#photo'), 'files', { value: [photoInvalide], configurable: true });
    $('#photo').dispatchEvent(new w.Event('change', { bubbles: true }));
    verifier(
      'Photo SVG refusée à l\'inscription',
      !$('#photo-error').classList.contains('hidden') &&
        /JPEG, PNG ou WEBP/i.test($('#photo-error').textContent) &&
        $('#photo-preview').classList.contains('hidden'),
      $('#photo-error').textContent
    );

    const photoValide = new w.File(['image'], 'devanture.png', { type: 'image/png' });
    Object.defineProperty($('#photo'), 'files', { value: [photoValide], configurable: true });
    $('#photo').dispatchEvent(new w.Event('change', { bubbles: true }));
    verifier(
      'Aperçu photo affiché à l\'inscription',
      $('#photo-error').classList.contains('hidden') && !$('#photo-preview').classList.contains('hidden')
    );

    $('#latitude').value = '5.359951';
    $('#longitude').value = '-4.008256';
    soumettre();
    await attendre(() => appels.pharmacie !== null);

    verifier(
      'Code gérant transmis',
      appels.pharmacie.get('code_gerant') === 'USER-TEST-00001',
      String(appels.pharmacie.get('code_gerant'))
    );
    verifier(
      'Nom de pharmacie transmis',
      appels.pharmacie.get('nom_pharmacie') === 'Pharmacie des Palmiers',
      String(appels.pharmacie.get('nom_pharmacie'))
    );
    verifier('Horaires transmis', Boolean(appels.pharmacie.get('horaires_en_semaine')));
    verifier('Assurances cochées transmises', appels.pharmacie.get('liste_assurance_accepte') !== null);
    verifier(
      'Coordonnées GPS transmises',
      appels.pharmacie.get('latitudePharmacie') === '5.359951' &&
        appels.pharmacie.get('longitudePharmacie') === '-4.008256',
      `${appels.pharmacie.get('latitudePharmacie')} / ${appels.pharmacie.get('longitudePharmacie')}`
    );
    verifier('Photo transmise à l\'inscription', Boolean(appels.pharmacie.get('photo')));
    verifier('Aucune erreur JS', erreurs.length === 0, erreurs.join(' | '));
  } catch (e) {
    verifier('Exécution', false, e.message);
  }

  w.close();
  return controles;
}

(async () => {
  const tous = await scenario();

  const ko = tous.filter((c) => !c.ok);
  tous.forEach((c) => console.log(`${c.ok ? 'OK  ' : 'ECHEC'} ${c.libelle}${c.detail ? ` [${c.detail}]` : ''}`));
  console.log(`\n${tous.length - ko.length}/${tous.length} contrôles réussis`);
  process.exit(ko.length ? 1 : 0);
})();
