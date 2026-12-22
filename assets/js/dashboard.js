/* Tableau de bord de l'espace pharmacie. */

(function () {
  const VIEWS = {
    accueil: { title: 'Accueil', subtitle: "Vue d'ensemble de votre pharmacie" },
    profil: { title: 'Profil pharmacie', subtitle: 'Informations, horaires et assurances' },
    annonces: { title: 'Annonces', subtitle: 'Publiez vos actualités' },
    statistiques: { title: 'Statistiques', subtitle: 'Performance de vos annonces' },
  };

  const state = {
    session: Session.get(),
    pharmacie: null,
    profilStatut: null, // 'ok' | 'absent' (aucune pharmacie liée) | 'erreur'
    annonces: [],
    assurances: [],
    periode: 7,
    photoSelectionnee: null,
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function setField(name, value) {
    $$(`[data-field="${name}"]`).forEach((el) => {
      el.textContent = value;
    });
  }

  function setStat(name, value) {
    $$(`[data-stat="${name}"]`).forEach((el) => {
      el.textContent = value;
    });
  }

  function hydrateIcons(root = document) {
    $$('[data-icon]', root).forEach((el) => {
      if (el.dataset.iconDone) return;
      el.innerHTML = Icons.svg(el.dataset.icon, el.className || 'h-5 w-5');
      el.dataset.iconDone = '1';
      el.classList.add('inline-flex');
    });
  }

  function initials(nom, prenom) {
    const a = (nom || '').trim().charAt(0);
    const b = (prenom || '').trim().charAt(0);
    return (a + b).toUpperCase() || 'GP';
  }

  function code() {
    return state.session ? state.session.codeUtilisateur : null;
  }

  function payloadData(reponse) {
    if (!reponse) return null;
    if (reponse.data !== undefined) return reponse.data;
    return reponse;
  }

  /* L'API renvoie tantôt un tableau, tantôt un objet d'erreur (ex.
     `{success:false, message:'…'}`) ou une liste au format texte. On normalise
     pour ne jamais appeler une méthode de tableau sur autre chose. */
  function tableau(valeur) {
    return Array.isArray(valeur) ? valeur : [];
  }

  /* Liste des assurances acceptées : tableau ou chaîne « A, B, C ». */
  function listeAssurances(pharmacie) {
    const brut =
      (pharmacie || {}).assurances_acceptees !== undefined
        ? pharmacie.assurances_acceptees
        : (pharmacie || {}).assurance_acceptees;

    if (Array.isArray(brut)) return brut.filter(Boolean);
    if (typeof brut === 'string') {
      return brut.split(',').map((nom) => nom.trim()).filter(Boolean);
    }
    return [];
  }

  /* ------------------------------ Navigation ------------------------------ */

  async function naviguer(hash) {
    const cible = (hash || '').replace('#/', '');
    const vue = VIEWS[cible] ? cible : 'accueil';

    $$('[data-view]').forEach((section) => {
      section.classList.toggle('hidden', section.dataset.view !== vue);
    });

    $$('[data-nav]').forEach((lien) => {
      lien.classList.toggle('is-active', lien.dataset.nav === vue);
    });

    $('#page-title').textContent = VIEWS[vue].title;
    $('#page-subtitle').textContent = VIEWS[vue].subtitle;

    fermerSidebar();

    if (vue === 'annonces') renderAnnonces();
    if (vue === 'profil') renderProfil();
    if (vue === 'statistiques') renderStatistiques();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------ Chargements ----------------------------- */

  async function chargerProfil() {
    state.profilEnErreur = false;
    state.profilStatut = null;
    try {
      const reponse = await Api.post(Endpoints.profilPharmacie, { code_gerant: code() });
      const data = payloadData(reponse);
      /* L'API répond 200 même lorsqu'aucune pharmacie n'est liée au gérant
         (`{success:false, message:"Aucune pharmacie trouvé"}`). On ne conserve
         que le vrai profil : sans `code_pharmacie`, les appels suivants
         enverraient « undefined » et déclencheraient un 403. */
      state.pharmacie = data && data.code_pharmacie ? data : null;
      state.profilStatut = state.pharmacie ? 'ok' : 'absent';
    } catch (err) {
      state.pharmacie = null;
      state.profilEnErreur = true;
      state.profilStatut = 'erreur';
      Toast.warning('Profil pharmacie indisponible pour le moment.');
    }
  }

  async function chargerAnnonces() {
    try {
      const reponse = await Api.get(Endpoints.annonces, { code_gerant: code() });
      state.annonces = tableau(reponse && reponse.data);
    } catch (err) {
      state.annonces = [];
    }
  }

  async function chargerAssurances() {
    try {
      const reponse = await Api.get(Endpoints.assurances);
      state.assurances = tableau(payloadData(reponse));
    } catch (err) {
      state.assurances = [];
    }
  }

  async function chargerTout() {
    await Promise.all([
      chargerProfil(),
      chargerAnnonces(),
      chargerAssurances(),
    ]);
    renderGlobal();
    renderAccueil();
    renderProfil();
    renderAssurances();
    renderAnnonces();
    renderStatistiques();
  }

  /* ------------------------------- Rendus -------------------------------- */

  function renderGlobal() {
    const s = state.session || {};
    setField('prenom-gerant', s.prenomUtilisateur || s.nomUtilisateur || 'Gérant');
    setField('aujourdhui', new Date().toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }));

    $('#user-name').textContent = [s.prenomUtilisateur, s.nomUtilisateur]
      .filter(Boolean)
      .join(' ') || 'Gérant';
    $('#user-avatar').textContent = initials(s.nomUtilisateur, s.prenomUtilisateur);

    const annee = $('#year');
    if (annee) annee.textContent = new Date().getFullYear();
  }

  function renderAccueil() {
    const p = state.pharmacie;

    if (p) {
      setField('pharmacie-nom', p.nom_pharmacie || 'Votre pharmacie');
      setField('pharmacie-adresse', [p.adresse_fournit, p.nom_ville || p.ville_pharmacie]
        .filter(Boolean)
        .join(', ') || 'Adresse non renseignée');
      setField('pharmacie-tel', p.numeros_pharmacie || '—');
      setField('pharmacie-email', p.email_pharmacie || '—');
      setField('pharmacie-statut', p.libelle_statut || 'Actif');

      const deGarde = Number(p.statut_garde ?? p.est_de_garde ?? 0) === 1;
      const chip = $('[data-field="garde-chip"]');
      chip.textContent = deGarde ? 'De garde' : 'Hors garde';
      chip.className = `chip self-start sm:self-auto ${deGarde ? 'bg-accent-500 text-white' : 'bg-white/15 text-white'}`;

      const photo = $('[data-field="pharmacie-photo"]');
      const placeholder = $('[data-field="pharmacie-photo-placeholder"]');
      if (p.photo_pharmacie) {
        photo.src = p.photo_pharmacie;
        photo.classList.remove('hidden');
        placeholder.classList.add('hidden');
        /* Une photo distante peut ne plus répondre : on revient à l'icône
           plutôt que d'afficher une image cassée. */
        photo.onerror = () => {
          photo.classList.add('hidden');
          placeholder.classList.remove('hidden');
        };
      }
    } else {
      const indisponible = state.profilEnErreur === true;
      setField('pharmacie-nom', indisponible ? 'Profil indisponible' : 'Aucune pharmacie');
      setField(
        'pharmacie-adresse',
        indisponible ? 'Connexion au serveur impossible' : 'Créez votre fiche pour apparaître aux patients'
      );
      setField('pharmacie-tel', '—');
      setField('pharmacie-email', '—');
      setField('pharmacie-statut', 'Non renseignée');
    }

    const invitation = $('#accueil-creation');
    if (invitation) {
      invitation.classList.toggle('hidden', Boolean(p) || state.profilEnErreur === true);
    }

    const vues = state.annonces.reduce((total, a) => total + (Number(a.nombreVue) || 0), 0);
    setStat('annonces', state.annonces.length);
    setStat('vues', state.annonces.length ? new Intl.NumberFormat('fr-FR').format(vues) : '—');
    setStat('assurances', state.pharmacie ? listeAssurances(state.pharmacie).length : '—');
  }

  function renderProfil() {
    const p = state.pharmacie;
    appliquerModeCreation(!p);

    if (!p) {
      // Pas encore de pharmacie : on préremplit avec les données du compte.
      $('#nom-pharmacie').value = '';
      $('#ville').value = (state.session && state.session.villeUtilisateur) || '';
      $('#adresse').value = (state.session && state.session.adresseUtilisateur) || '';
      $('#telephone').value = (state.session && state.session.numeroUtilisateur) || '';
      $('#email').value = '';
      $('#latitude').value = '';
      $('#longitude').value = '';

      const preview = $('#photo-preview');
      const placeholder = $('#photo-placeholder');
      if (state.photoSelectionnee) {
        preview.src = URL.createObjectURL(state.photoSelectionnee);
        preview.classList.remove('hidden');
        placeholder.classList.add('hidden');
      } else {
        preview.classList.add('hidden');
        placeholder.classList.remove('hidden');
      }

      renderAssurances();
      return;
    }

    $('#nom-pharmacie').value = p.nom_pharmacie || '';
    $('#ville').value = p.nom_ville || p.ville_pharmacie || '';
    $('#adresse').value = p.adresse_fournit || '';
    $('#telephone').value = p.numeros_pharmacie || '';
    $('#email').value = p.email_pharmacie || '';
    $('#latitude').value = coordonneeAffichable(p.latitude);
    $('#longitude').value = coordonneeAffichable(p.longitude);

    const preview = $('#photo-preview');
    const placeholder = $('#photo-placeholder');
    const source = state.photoSelectionnee
      ? URL.createObjectURL(state.photoSelectionnee)
      : p.photo_pharmacie;
    if (source) {
      preview.src = source;
      preview.classList.remove('hidden');
      placeholder.classList.add('hidden');
      /* Photo distante indisponible : on revient à l'icône de repli. */
      preview.onerror = () => {
        preview.classList.add('hidden');
        placeholder.classList.remove('hidden');
      };
    }

    appliquerHoraires(p);

    const deGarde = Number(p.statut_garde ?? p.est_de_garde ?? 0) === 1;
    majToggleGarde(deGarde);
    setField('garde-maj', p.derniere_maj_garde
      ? `Dernière mise à jour : ${Format.dateLong(p.derniere_maj_garde)}`
      : 'Dernière mise à jour : —');
    setField('garde-libelle', deGarde
      ? 'Votre pharmacie est actuellement de garde.'
      : 'Activez le mode garde pour être visible en priorité.');

    renderAssurances();
  }

  function extrairePlage(valeur) {
    const brut = String(valeur || '').trim();
    if (!brut || /ferm/i.test(brut)) return ['', ''];
    const parts = brut.split(/\s*[-–]\s*/);
    return [parts[0] || '', parts[1] || ''];
  }

  function appliquerHoraires(p) {
    const sem = extrairePlage(p.horaire_semaine || p.horaires_en_semaine);
    const sam = extrairePlage(p.horaire_samedi || p.horaires_samedi);
    const dim = extrairePlage(p.horaire_dimanche || p.horaires_dimanche);

    $('#h-sem-ouverture').value = sem[0];
    $('#h-sem-fermeture').value = sem[1];
    $('#h-sam-ouverture').value = sam[0];
    $('#h-sam-fermeture').value = sam[1];
    $('#h-dim-ouverture').value = dim[0];
    $('#h-dim-fermeture').value = dim[1];

    const ouvert = Boolean(dim[0] && dim[1]);
    $('#ouvert-dimanche').checked = ouvert;
    $('#dimanche-horaires').classList.toggle('hidden', !ouvert);
  }

  /**
   * Bascule l'affichage de la section profil entre « modification » et
   * « création » (compte gérant sans pharmacie enregistrée).
   */
  function appliquerModeCreation(creation) {
    state.modeCreation = creation;

    const bandeau = $('#profil-creation');
    if (bandeau) bandeau.classList.toggle('hidden', !creation);

    const carteGarde = $('#garde-carte');
    if (carteGarde) carteGarde.classList.toggle('hidden', creation);

    const libelle = $('#save-profil-label');
    if (libelle) libelle.textContent = creation ? 'Créer ma pharmacie' : 'Enregistrer les modifications';
  }

  function majToggleGarde(actif) {
    $$('[data-garde]').forEach((btn) => {
      const selectionne = (btn.dataset.garde === '1') === actif;
      btn.classList.toggle('bg-white', selectionne);
      btn.classList.toggle('text-brand-800', selectionne);
      btn.classList.toggle('shadow-sm', selectionne);
      btn.classList.toggle('text-slate-500', !selectionne);
    });
  }

  function renderAssurances() {
    const conteneur = $('#assurances-list');
    if (!state.assurances.length) {
      conteneur.innerHTML = '<p class="text-sm text-slate-500">Aucune assurance disponible.</p>';
      return;
    }

    const selectionnees = new Set(
      listeAssurances(state.pharmacie).map((nom) => String(nom).toLowerCase())
    );

    conteneur.innerHTML = state.assurances
      .map((assurance) => {
        const cochee = selectionnees.has(String(assurance.nom_assurance).toLowerCase());
        return `
          <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 transition hover:border-brand-300 hover:bg-brand-50/40">
            <input type="checkbox" name="assurance" value="${escapeHtml(assurance.nom_assurance)}"
                   ${cochee ? 'checked' : ''}
                   class="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
            <span class="text-sm text-slate-700">${escapeHtml(assurance.nom_assurance)}</span>
          </label>`;
      })
      .join('');

    majCompteurAssurances();
  }

  function majCompteurAssurances() {
    const total = $$('#assurances-list input[name="assurance"]:checked').length;
    setField('assurances-count', `${total} assurance(s) sélectionnée(s)`);
  }

  function renderAnnonces() {
    const conteneur = $('#annonces-list');
    setStat('annonces', state.annonces.length);

    if (!state.annonces.length) {
      conteneur.innerHTML = `
        <div class="card col-span-full flex flex-col items-center px-6 py-14 text-center">
          <span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            ${Icons.svg('megaphone', 'h-8 w-8')}
          </span>
          <h3 class="mt-5 text-lg font-semibold text-slate-900">Aucune annonce</h3>
          <p class="mt-1 text-sm text-slate-500">Créez votre première annonce pour informer vos patients.</p>
          <button type="button" data-open-annonce class="btn-primary mt-6">
            ${Icons.svg('plus', 'h-4 w-4')} Créer une annonce
          </button>
        </div>`;
      $('[data-open-annonce]', conteneur).addEventListener('click', ouvrirModalAnnonce);
      return;
    }

    const tones = {
      Promotion: 'bg-accent-50 text-accent-600',
      Information: 'bg-sky-50 text-sky-600',
      Urgence: 'bg-red-50 text-red-600',
    };

    conteneur.innerHTML = state.annonces
      .map((a) => {
        const type = a.libelle_type_annonce || 'Information';
        const ton = tones[type] || 'bg-slate-100 text-slate-600';
        return `
          <article class="card flex flex-col p-5">
            <div class="flex items-start justify-between gap-3">
              <span class="chip ${ton}">${escapeHtml(type)}</span>
              <button type="button" data-supprimer="${a.id_annonce}"
                      class="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      aria-label="Supprimer l'annonce">
                ${Icons.svg('trash', 'h-5 w-5')}
              </button>
            </div>
            <h3 class="mt-3 text-base font-semibold text-slate-900">${escapeHtml(a.titre)}</h3>
            <p class="mt-1.5 line-clamp-3 text-sm leading-relaxed text-slate-600">${escapeHtml(a.contenu)}</p>
            <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
              <span class="inline-flex items-center gap-1.5">${Icons.svg('calendar', 'h-4 w-4')} ${Format.date(a.date_publication)}</span>
              <span class="inline-flex items-center gap-1.5">${Icons.svg('eye', 'h-4 w-4')} ${Number(a.nombreVue) || 0} vues</span>
            </div>
          </article>`;
      })
      .join('');

    $$('[data-supprimer]', conteneur).forEach((btn) => {
      btn.addEventListener('click', () => supprimerAnnonce(btn.dataset.supprimer));
    });
  }

  /* ------------------------- Statistiques --------------------------------- */

  function dateValide(valeur) {
    if (!valeur) return null;
    const d = new Date(String(valeur).replace(/-/g, '/'));
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function dansPeriode(valeur) {
    if (!state.periode) return true;
    const d = dateValide(valeur);
    if (!d) return false;
    return d.getTime() >= Date.now() - state.periode * 86400000;
  }

  function nombre(value) {
    return new Intl.NumberFormat('fr-FR').format(Number(value) || 0);
  }

  function renderStatistiques() {
    const libelle = state.periode
      ? `Période analysée : ${state.periode} derniers jours`
      : 'Période analysée : tout l\'historique';
    setField('st-periode-libelle', libelle);
    majBoutonsPeriode();

    const annonces = state.annonces || [];
    const annoncesPeriode = annonces.filter((a) => dansPeriode(a.date_publication));
    const vuesTotales = annonces.reduce((total, a) => total + (Number(a.nombreVue) || 0), 0);

    setStat('st-annonces', nombre(annoncesPeriode.length));
    setStat('st-vues', nombre(vuesTotales));
    setStat('st-vues-moy', annonces.length ? (vuesTotales / annonces.length).toFixed(1) : '0');

    renderClassementAnnonces();
    renderGraphiques(annonces);
  }

  function majBoutonsPeriode() {
    $$('[data-periode]').forEach((btn) => {
      const active = Number(btn.dataset.periode) === state.periode;
      btn.classList.toggle('bg-white', active);
      btn.classList.toggle('text-brand-800', active);
      btn.classList.toggle('shadow-sm', active);
      btn.classList.toggle('text-slate-500', !active);
    });
  }

  function renderClassementAnnonces() {
    const conteneur = $('#stats-classement');
    if (!conteneur) return;

    const meilleures = [...state.annonces]
      .sort((a, b) => (Number(b.nombreVue) || 0) - (Number(a.nombreVue) || 0))
      .slice(0, 6);

    if (!meilleures.length) {
      conteneur.innerHTML =
        '<tr><td colspan="4" class="px-6 py-8 text-center text-sm text-slate-400">Aucune annonce publiée</td></tr>';
      return;
    }

    conteneur.innerHTML = meilleures
      .map(
        (a) => `
        <tr class="transition hover:bg-slate-50/70">
          <td class="max-w-xs px-6 py-3.5">
            <p class="truncate font-medium text-slate-900">${escapeHtml(a.titre)}</p>
          </td>
          <td class="px-4 py-3.5">
            <span class="chip bg-slate-100 text-slate-600">${escapeHtml(a.libelle_type_annonce || 'Information')}</span>
          </td>
          <td class="whitespace-nowrap px-4 py-3.5 text-slate-500">${Format.date(a.date_publication)}</td>
          <td class="px-6 py-3.5 text-right font-semibold text-slate-900">${nombre(a.nombreVue)}</td>
        </tr>`
      )
      .join('');
  }

  function publicationsParPeriode(annonces) {
    const parJour = new Map();

    [...annonces]
      .sort((a, b) => {
        const ga = dateValide(a.date_publication);
        const gb = dateValide(b.date_publication);
        return (ga ? ga.getTime() : 0) - (gb ? gb.getTime() : 0);
      })
      .forEach((a) => {
        const d = dateValide(a.date_publication);
        if (!d) return;
        const cle = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
        parJour.set(cle, (parJour.get(cle) || 0) + 1);
      });

    let entrees = [...parJour.entries()].map(([label, valeur]) => ({ label, valeur }));

    if (entrees.length > 31) {
      const parMois = new Map();
      entrees.forEach((e) => {
        const cle = e.label.split(' ')[1] || e.label;
        parMois.set(cle, (parMois.get(cle) || 0) + e.valeur);
      });
      entrees = [...parMois.entries()].map(([label, valeur]) => ({ label, valeur }));
    }

    return entrees;
  }

  function renderGraphiques(annonces) {
    const top = [...annonces]
      .sort((a, b) => (Number(b.nombreVue) || 0) - (Number(a.nombreVue) || 0))
      .slice(0, 6)
      .map((a) => ({ label: a.titre, valeur: Number(a.nombreVue) || 0 }));

    const couleursTypes = {
      Promotion: '#F57C00',
      Information: '#1976D2',
      Urgence: '#E11D48',
    };
    const parType = {};
    annonces.forEach((a) => {
      const type = a.libelle_type_annonce || 'Information';
      parType[type] = (parType[type] || 0) + 1;
    });
    const parts = Object.entries(parType).map(([label, valeur], i) => ({
      label,
      valeur,
      couleur: couleursTypes[label] || Charts.PALETTE[i % Charts.PALETTE.length],
    }));

    $('#chart-vues-annonces').innerHTML = Charts.barresHorizontales(top, { couleur: '#1B8A5A' });
    $('#chart-types').innerHTML = Charts.anneau(parts, {
      centre: annonces.length,
      sousTitre: 'annonces',
    });
    $('#chart-publications').innerHTML = Charts.barresVerticales(
      publicationsParPeriode(annonces.filter((a) => dansPeriode(a.date_publication))),
      { couleur: '#F57C00' }
    );
  }

  /* ------------------------------ Actions -------------------------------- */

  async function basculerGarde(valeur) {
    if (!state.pharmacie) {
      Toast.error('Profil pharmacie non chargé.');
      return;
    }

    const confirmation = Modal.open({
      title: valeur ? 'Activation du mode garde' : 'Désactivation du mode garde',
      body: '<div class="flex items-center gap-3"><span class="h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-700"></span><span>Traitement en cours…</span></div>',
      dismissable: false,
    });

    try {
      const reponse = await Api.put(Endpoints.modifierGarde, {
        code_pharmacie: state.pharmacie.code_pharmacie,
        est_de_garde: valeur,
      });

      if (reponse && reponse.success === false) {
        throw new ApiError(reponse.message || ' mise à jour impossible', 400);
      }

      state.pharmacie.statut_garde = valeur ? 1 : 0;
      state.pharmacie.est_de_garde = valeur ? 1 : 0;
      state.pharmacie.derniere_maj_garde = new Date().toISOString().slice(0, 19).replace('T', ' ');

      confirmation.remove();
      document.body.style.overflow = '';
      renderProfil();
      renderAccueil();

      Toast.success(
        valeur
          ? 'Pharmacie de garde activée. Vous êtes visible en priorité.'
          : 'Mode garde désactivé.'
      );
    } catch (err) {
      confirmation.remove();
      document.body.style.overflow = '';
      majToggleGarde(!valeur);
      Toast.error(err.message || 'Impossible de modifier le statut de garde.');
    }
  }

  function construireHoraire(ouverture, fermeture, actif) {
    if (!actif) return 'Fermée';
    if (!ouverture || !fermeture) return 'Fermée';
    return `${ouverture} - ${fermeture}`;
  }

  /* L'API renvoie 0/0 lorsqu'aucune coordonnée n'a été enregistrée : on affiche
     alors des champs vides plutôt que « 0 », qui n'a pas de sens à Abidjan. */
  function coordonneeAffichable(valeur) {
    if (valeur === undefined || valeur === null || valeur === '') return '';
    const nombre = Number(valeur);
    if (!Number.isFinite(nombre) || nombre === 0) return '';
    return String(nombre);
  }

  /* Renvoie null si aucun GPS n'est saisi, false si la saisie est incomplète ou
     invalide, sinon les deux valeurs à transmettre. */
  function coordonneesSaisies() {
    const latitude = $('#latitude').value.trim();
    const longitude = $('#longitude').value.trim();
    if (!latitude && !longitude) return null;
    if (!latitude || !longitude) return false;

    const lat = Number(latitude);
    const lon = Number(longitude);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      return false;
    }
    return { latitude, longitude };
  }

  function ajouterCoordonnees(form, coordonnees, defautZero) {
    if (coordonnees) {
      form.append('latitudePharmacie', coordonnees.latitude);
      form.append('longitudePharmacie', coordonnees.longitude);
    } else if (defautZero) {
      form.append('latitudePharmacie', '0');
      form.append('longitudePharmacie', '0');
    }
  }

  function remplirPositionActuelle() {
    if (!navigator.geolocation) {
      Toast.error("La géolocalisation n'est pas disponible sur ce navigateur.");
      return;
    }

    const bouton = $('#btn-position');
    bouton.disabled = true;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        $('#latitude').value = position.coords.latitude.toFixed(6);
        $('#longitude').value = position.coords.longitude.toFixed(6);
        bouton.disabled = false;
        Toast.success('Position récupérée. Enregistrez pour la publier.');
      },
      () => {
        bouton.disabled = false;
        Toast.error('Impossible de récupérer votre position. Saisissez les coordonnées manuellement.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  async function enregistrerProfil() {
    const nom = $('#nom-pharmacie').value.trim();
    const adresse = $('#adresse').value.trim();
    const telephone = $('#telephone').value.trim();

    if (!nom || !adresse || !telephone) {
      Toast.error('Veuillez remplir les champs obligatoires : nom, adresse et téléphone.');
      return;
    }

    if (!state.pharmacie) {
      /* Création uniquement si l'API a confirmé qu'aucune pharmacie n'est
         rattachée au compte. Sur une erreur réseau ou un profil illisible, on
         n'écrit rien (sinon : doublon de pharmacie ou 403 avec un code vide). */
      if (state.profilStatut === 'absent') {
        await creerPharmacie();
      } else {
        Toast.error('Profil pharmacie indisponible. Rechargez la page avant d\'enregistrer.');
      }
      return;
    }

    const codePharmacie = state.pharmacie.code_pharmacie;
    if (!codePharmacie) {
      Toast.error('Code pharmacie manquant. Rechargez la page avant d\'enregistrer.');
      return;
    }

    const assurances = $$('#assurances-list input[name="assurance"]:checked').map(
      (input) => input.value
    );

    const coordonnees = coordonneesSaisies();
    if (coordonnees === false) {
      Toast.error('Renseignez une latitude et une longitude valides (ou laissez les deux champs vides).');
      return;
    }

    const dimancheActif = $('#ouvert-dimanche').checked;
    const form = new FormData();
    form.append('code_pharmacie', codePharmacie);
    form.append('nom_pharmacie', nom);
    form.append('ville_pharmacie', $('#ville').value.trim() || 'Abidjan');
    form.append('adresse_fournit', adresse);
    form.append('numero_pharmacie', telephone);
    form.append('email_pharmacie', $('#email').value.trim());
    form.append(
      'horaires_en_semaine',
      construireHoraire($('#h-sem-ouverture').value, $('#h-sem-fermeture').value, true)
    );
    form.append(
      'horaires_samedi',
      construireHoraire($('#h-sam-ouverture').value, $('#h-sam-fermeture').value, true)
    );
    form.append(
      'horaires_dimanche',
      construireHoraire($('#h-dim-ouverture').value, $('#h-dim-fermeture').value, dimancheActif)
    );
    form.append('liste_assurance_accepte', JSON.stringify(assurances));
    ajouterCoordonnees(form, coordonnees, false);
    if (state.photoSelectionnee) form.append('photo', state.photoSelectionnee);

    const bouton = $('#save-profil');
    bouton.disabled = true;

    try {
      const reponse = await Api.update(Endpoints.modifierPharmacie, form);
      if (reponse && reponse.success === false) {
        throw new ApiError(reponse.message || 'Enregistrement impossible', 400);
      }

      state.photoSelectionnee = null;
      $('#photo-input').value = '';
      $('#photo-upload').hidden = true;

      await chargerProfil();
      renderAccueil();
      renderProfil();
      Toast.success('Modifications enregistrées avec succès.');
    } catch (err) {
      Toast.error(err.message || "L'enregistrement a échoué.");
    } finally {
      bouton.disabled = false;
    }
  }

  /** Création du profil pharmacie (compte gérant sans pharmacie). */
  async function creerPharmacie() {
    const nom = $('#nom-pharmacie').value.trim();
    const adresse = $('#adresse').value.trim();
    const telephone = $('#telephone').value.trim();

    if (!nom || !adresse || !telephone) {
      Toast.error('Veuillez remplir les champs obligatoires : nom, adresse et téléphone.');
      return;
    }

    const assurances = $$('#assurances-list input[name="assurance"]:checked').map(
      (input) => input.value
    );
    const coordonnees = coordonneesSaisies();
    if (coordonnees === false) {
      Toast.error('Renseignez une latitude et une longitude valides (ou laissez les deux champs vides).');
      return;
    }
    const dimancheActif = $('#ouvert-dimanche').checked;

    const form = new FormData();
    form.append('code_gerant', code());
    form.append('nom_pharmacie', nom);
    form.append('ville_pharmacie', $('#ville').value.trim() || 'Abidjan');
    form.append('adresse_fournit', adresse);
    form.append('numero_pharmacie', telephone);
    form.append('email_pharmacie', $('#email').value.trim());
    form.append(
      'horaires_en_semaine',
      construireHoraire($('#h-sem-ouverture').value, $('#h-sem-fermeture').value, true)
    );
    form.append(
      'horaires_samedi',
      construireHoraire($('#h-sam-ouverture').value, $('#h-sam-fermeture').value, true)
    );
    form.append(
      'horaires_dimanche',
      construireHoraire($('#h-dim-ouverture').value, $('#h-dim-fermeture').value, dimancheActif)
    );
    form.append('liste_assurance_accepte', JSON.stringify(assurances));
    ajouterCoordonnees(form, coordonnees, true);
    if (state.photoSelectionnee) form.append('photo', state.photoSelectionnee);

    const bouton = $('#save-profil');
    bouton.disabled = true;

    try {
      const reponse = await Api.send(Endpoints.ajouterPharmacie, form);
      if (reponse && reponse.success === false) {
        throw new ApiError(reponse.message || 'Création impossible', 400);
      }

      state.photoSelectionnee = null;
      $('#photo-input').value = '';
      $('#photo-upload').hidden = true;

      await chargerProfil();
      appliquerModeCreation(!state.pharmacie);
      renderAccueil();
      renderProfil();
      Toast.success('Votre pharmacie a été créée avec succès.');
    } catch (err) {
      Toast.error(err.message || 'La création de la pharmacie a échoué.');
    } finally {
      bouton.disabled = false;
    }
  }

  async function publierPhoto() {
    if (!state.photoSelectionnee || !state.pharmacie) {
      Toast.warning('Sélectionnez d\'abord une photo.');
      return;
    }

    /* La mise à jour de la photo passe par la route de modification : elle est
       protégée par le contrôle de propriété et accepte les champs optionnels
       (ici, uniquement `photo`). */
    const form = new FormData();
    form.append('code_pharmacie', state.pharmacie.code_pharmacie);
    form.append('photo', state.photoSelectionnee);

    const bouton = $('#photo-upload');
    bouton.disabled = true;

    try {
      const reponse = await Api.update(Endpoints.modifierPharmacie, form);
      if (reponse && reponse.success === false) {
        throw new ApiError(reponse.message || 'Upload impossible', 400);
      }
      state.photoSelectionnee = null;
      $('#photo-input').value = '';
      bouton.hidden = true;
      await chargerProfil();
      renderProfil();
      renderAccueil();
      Toast.success('Photo mise à jour avec succès.');
    } catch (err) {
      Toast.error(err.message || "L'envoi de la photo a échoué.");
    } finally {
      bouton.disabled = false;
    }
  }

  function ouvrirModalAnnonce() {
    const modal = Modal.open({
      title: 'Nouvelle annonce',
      size: 'max-w-xl',
      body: `
        <form id="form-annonce" class="space-y-5">
          <div>
            <span class="label">Type d'annonce</span>
            <div class="flex flex-wrap gap-2" id="type-annonce">
              ${['Information', 'Promotion', 'Urgence']
                .map(
                  (type, index) => `
                  <button type="button" data-type="${type}"
                          class="chip border ${index === 0 ? 'border-brand-800 bg-brand-800 text-white' : 'border-slate-200 bg-white text-slate-600'}">
                    ${type}
                  </button>`
                )
                .join('')}
            </div>
          </div>
          <div>
            <label class="label" for="annonce-titre">Titre</label>
            <input id="annonce-titre" class="input" type="text" maxlength="120" placeholder="Ex : Promotion sur les vitamines" />
            <p class="mt-1.5 hidden text-xs font-medium text-red-600" data-error="titre"></p>
          </div>
          <div>
            <label class="label" for="annonce-contenu">Description</label>
            <textarea id="annonce-contenu" class="input" rows="5" maxlength="800" placeholder="Décrivez votre annonce…"></textarea>
            <p class="mt-1.5 hidden text-xs font-medium text-red-600" data-error="contenu"></p>
          </div>
        </form>`,
      footer: `
        <button type="button" data-cancel class="btn-ghost">Annuler</button>
        <button type="button" data-publish class="btn-primary">Publier</button>`,
    });

    let type = 'Information';
    $$('[data-type]', modal).forEach((chip) => {
      chip.addEventListener('click', () => {
        type = chip.dataset.type;
        $$('[data-type]', modal).forEach((autre) => {
          const selectionne = autre === chip;
          autre.className = `chip border ${selectionne ? 'border-brand-800 bg-brand-800 text-white' : 'border-slate-200 bg-white text-slate-600'}`;
        });
      });
    });

    $('[data-cancel]', modal).addEventListener('click', Modal.close);
    $('[data-publish]', modal).addEventListener('click', async () => {
      const titre = $('#annonce-titre').value.trim();
      const contenu = $('#annonce-contenu').value.trim();
      const erreurTitre = $('[data-error="titre"]', modal);
      const erreurContenu = $('[data-error="contenu"]', modal);

      erreurTitre.classList.add('hidden');
      erreurContenu.classList.add('hidden');

      if (!titre) {
        erreurTitre.textContent = 'Veuillez entrer un titre.';
        erreurTitre.classList.remove('hidden');
        return;
      }
      if (!contenu) {
        erreurContenu.textContent = 'Veuillez entrer une description.';
        erreurContenu.classList.remove('hidden');
        return;
      }

      const bouton = $('[data-publish]', modal);
      bouton.disabled = true;
      bouton.textContent = 'Publication…';

      try {
        const reponse = await Api.post(Endpoints.envoyerAnnonce, {
          titre,
          contenu,
          code_gerant: code(),
          type_annonce: type,
        });
        if (reponse && reponse.success === false) {
          throw new ApiError(reponse.message || 'Publication impossible', 400);
        }

        Modal.close();
        await chargerAnnonces();
        renderAnnonces();
        setStat('annonces', state.annonces.length);
        Toast.success('Annonce publiée avec succès.');
      } catch (err) {
        bouton.disabled = false;
        bouton.textContent = 'Publier';
        Toast.error(err.message || "La publication a échoué.");
      }
    });
  }

  async function supprimerAnnonce(id) {
    const confirme = await Modal.confirm({
      title: 'Confirmer la suppression',
      message: 'Voulez-vous vraiment supprimer cette annonce ? Cette action est définitive.',
      confirmLabel: 'Supprimer',
      tone: 'danger',
    });

    if (!confirme) return;

    try {
      await Api.del(Endpoints.supprimerAnnonce, { id_annonce: id });
      await chargerAnnonces();
      renderAnnonces();
      setStat('annonces', state.annonces.length);
      Toast.success('Annonce supprimée.');
    } catch (err) {
      Toast.error(err.message || 'La suppression a échoué.');
    }
  }

  /* ------------------------------ Interface ------------------------------ */

  function ouvrirSidebar() {
    $('#sidebar').classList.remove('-translate-x-full');
    $('#sidebar-overlay').classList.remove('hidden');
  }

  function fermerSidebar() {
    if (window.innerWidth < 1024) {
      $('#sidebar').classList.add('-translate-x-full');
      $('#sidebar-overlay').classList.add('hidden');
    }
  }

  async function deconnecter() {
    const confirme = await Modal.confirm({
      title: 'Déconnexion',
      message: 'Voulez-vous vraiment vous déconnecter ?',
      confirmLabel: 'Déconnexion',
      tone: 'danger',
    });
    if (confirme) {
      Session.clear();
      window.location.href = '/connexion';
    }
  }

  function binder() {
    $('#sidebar-open').addEventListener('click', ouvrirSidebar);
    $('#sidebar-close').addEventListener('click', fermerSidebar);
    $('#sidebar-overlay').addEventListener('click', fermerSidebar);
    $('#logout-btn').addEventListener('click', deconnecter);
    $('#topbar-logout').addEventListener('click', deconnecter);

    $$('[data-action="go"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.location.hash = btn.dataset.target;
      });
    });

    $$('[data-garde]').forEach((btn) => {
      btn.addEventListener('click', () => basculerGarde(btn.dataset.garde === '1'));
    });

    $('#ouvert-dimanche').addEventListener('change', (event) => {
      $('#dimanche-horaires').classList.toggle('hidden', !event.target.checked);
    });

    $('#assurances-list').addEventListener('change', majCompteurAssurances);
    $('#save-profil').addEventListener('click', enregistrerProfil);
    $('#new-annonce').addEventListener('click', ouvrirModalAnnonce);

    $$('[data-periode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.periode = Number(btn.dataset.periode);
        renderStatistiques();
      });
    });

    $('#photo-input').addEventListener('change', (event) => {
      const fichier = event.target.files && event.target.files[0];
      if (!fichier) return;
      state.photoSelectionnee = fichier;
      const preview = $('#photo-preview');
      preview.src = URL.createObjectURL(fichier);
      preview.classList.remove('hidden');
      $('#photo-placeholder').classList.add('hidden');
      $('#photo-upload').hidden = false;
    });
    $('#photo-upload').addEventListener('click', publierPhoto);
    $('#btn-position').addEventListener('click', remplirPositionActuelle);

    window.addEventListener('hashchange', () => {
      naviguer(window.location.hash);
    });
  }

  async function init() {
    hydrateIcons();

    if (!state.session || !state.session.codeUtilisateur) {
      window.location.replace('/connexion');
      return;
    }

    binder();
    renderGlobal();
    await chargerTout();
    renderGlobal();
    naviguer(window.location.hash || '#/accueil');
  }

  init().catch((err) => {
    console.error(err);
    Toast.error('Le tableau de bord n\'a pas pu être initialisé.');
  });
})();
