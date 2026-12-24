/* Tableau de bord de l'espace pharmacie. */

(function () {
  const VIEWS = {
    accueil: { title: 'Accueil', subtitle: "Vue d'ensemble de votre pharmacie" },
    profil: { title: 'Profil pharmacie', subtitle: 'Informations, horaires et assurances' },
  };

  const state = {
    session: Session.get(),
    pharmacie: null,
    profilStatut: null, // 'ok' | 'absent' (aucune pharmacie liée) | 'erreur'
    assurances: [],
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

  /* -------------------------------- Photo --------------------------------- */

  let photoPreviewUrl = null;

  function libererApercuPhoto() {
    if (!photoPreviewUrl) return;
    try {
      URL.revokeObjectURL(photoPreviewUrl);
    } catch (err) {
      /* URL.revokeObjectURL indisponible (tests). */
    }
    photoPreviewUrl = null;
  }

  function afficherApercuPhoto(fichier) {
    libererApercuPhoto();
    const preview = $('#photo-preview');
    const placeholder = $('#photo-placeholder');
    if (!preview || !placeholder) return;
    photoPreviewUrl = URL.createObjectURL(fichier);
    preview.onerror = () => {
      preview.classList.add('hidden');
      placeholder.classList.remove('hidden');
    };
    preview.src = photoPreviewUrl;
    preview.classList.remove('hidden');
    placeholder.classList.add('hidden');
  }

  function afficherPhotoDistante(url) {
    libererApercuPhoto();
    const preview = $('#photo-preview');
    const placeholder = $('#photo-placeholder');
    if (!preview || !placeholder) return;
    if (!url) {
      preview.removeAttribute('src');
      preview.classList.add('hidden');
      placeholder.classList.remove('hidden');
      return;
    }
    /* Photo distante indisponible : on revient à l'icône de repli. */
    preview.onerror = () => {
      preview.classList.add('hidden');
      placeholder.classList.remove('hidden');
    };
    preview.src = url;
    preview.classList.remove('hidden');
    placeholder.classList.add('hidden');
  }

  function reinitialiserPhotoSelectionnee() {
    state.photoSelectionnee = null;
    const input = $('#photo-input');
    if (input) input.value = '';
    const bouton = $('#photo-upload');
    if (bouton) bouton.hidden = true;
    afficherPhotoDistante(null);
  }

  function afficherErreurPhoto(message) {
    const zone = $('#photo-error');
    if (!zone) return;
    zone.textContent = message || '';
    zone.classList.toggle('hidden', !message);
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

    if (vue === 'profil') {
      renderProfil();
      tenterLocalisationAutomatique();
    }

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
      chargerAssurances(),
    ]);
    renderGlobal();
    renderAccueil();
    renderProfil();
    renderAssurances();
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
        /* Une photo distante peut ne plus répondre : on revient à l'icône
           plutôt que d'afficher une image cassée. */
        photo.onerror = () => {
          photo.classList.add('hidden');
          placeholder.classList.remove('hidden');
        };
        photo.src = p.photo_pharmacie;
        photo.classList.remove('hidden');
        placeholder.classList.add('hidden');
      } else {
        photo.removeAttribute('src');
        photo.classList.add('hidden');
        placeholder.classList.remove('hidden');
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

      if (state.photoSelectionnee) {
        afficherApercuPhoto(state.photoSelectionnee);
      } else {
        afficherPhotoDistante(null);
      }

      renderAssurances();
      majPositionSaisie();
      return;
    }

    $('#nom-pharmacie').value = p.nom_pharmacie || '';
    $('#ville').value = p.nom_ville || p.ville_pharmacie || '';
    $('#adresse').value = p.adresse_fournit || '';
    $('#telephone').value = p.numeros_pharmacie || '';
    $('#email').value = p.email_pharmacie || '';
    $('#latitude').value = coordonneeAffichable(p.latitude);
    $('#longitude').value = coordonneeAffichable(p.longitude);
    majPositionSaisie();

    if (state.photoSelectionnee) {
      afficherApercuPhoto(state.photoSelectionnee);
    } else {
      afficherPhotoDistante(p.photo_pharmacie);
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

    /* En création, la photo part avec le formulaire « Créer ma pharmacie » :
       le bouton de publication séparé n'a de sens que pour une pharmacie existante. */
    const boutonPhoto = $('#photo-upload');
    if (boutonPhoto) boutonPhoto.hidden = creation || !state.photoSelectionnee;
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

  let localisationEnCours = null;
  let localisationRefusee = false;

  function analyserPosition() {
    return Localisation.analyser($('#latitude').value.trim(), $('#longitude').value.trim());
  }

  function majLienPosition(position) {
    const lien = $('#lien-position');
    if (!lien) return;
    if (position && position.statut === 'ok') {
      lien.href = Localisation.lienGoogleMaps(position.latitude, position.longitude);
      lien.hidden = false;
    } else {
      lien.hidden = true;
      lien.removeAttribute('href');
    }
  }

  function majStatutPosition(texte, estErreur) {
    const statut = $('#position-statut');
    if (!statut) return;
    statut.textContent = texte;
    statut.classList.toggle('text-red-600', Boolean(estErreur));
    statut.classList.toggle('text-slate-500', !estErreur);
  }

  function majPositionSaisie() {
    const position = analyserPosition();
    if (position.statut === 'ok') {
      majStatutPosition(
        `Position : ${Localisation.formater(position.latitude)}, ${Localisation.formater(position.longitude)}. Vérifiez qu'elle correspond à la pharmacie.`,
        false
      );
    } else if (position.statut === 'vide') {
      majStatutPosition('Position de la pharmacie — récupérée automatiquement depuis votre appareil.', false);
    } else {
      majStatutPosition(position.message, true);
    }
    majLienPosition(position);
    return position;
  }

  function ajouterCoordonnees(form, position) {
    form.append('latitudePharmacie', Localisation.formater(position.latitude));
    form.append('longitudePharmacie', Localisation.formater(position.longitude));
  }

  function remplirPositionActuelle(options = {}) {
    if (localisationEnCours) return localisationEnCours;

    const bouton = $('#btn-position');
    if (bouton) bouton.disabled = true;
    majStatutPosition('Recherche de votre position...', false);

    localisationEnCours = Localisation.positionActuelle()
      .then((position) => {
        $('#latitude').value = Localisation.formater(position.latitude);
        $('#longitude').value = Localisation.formater(position.longitude);
        localisationRefusee = false;
        const analyse = majPositionSaisie();
        if (analyse.statut === 'ok') {
          if (!options.silencieux) {
            Toast.success('Position récupérée. Vérifiez qu\'elle correspond à la pharmacie, puis enregistrez.');
          }
        } else if (!options.silencieux) {
          Toast.error(analyse.message);
        }
        return analyse;
      })
      .catch((err) => {
        localisationRefusee = true;
        majStatutPosition(err.message, true);
        majLienPosition(null);
        if (!options.silencieux) Toast.error(err.message);
        throw err;
      })
      .finally(() => {
        localisationEnCours = null;
        if (bouton) bouton.disabled = false;
      });

    return localisationEnCours;
  }

  function tenterLocalisationAutomatique() {
    if (localisationEnCours || localisationRefusee) return;
    const position = analyserPosition();
    if (position.statut === 'ok') {
      majPositionSaisie();
      return;
    }
    if (position.statut === 'incomplet' || position.statut === 'invalide') return;
    remplirPositionActuelle({ silencieux: true }).catch(() => {});
  }

  async function assurerPosition() {
    let position = analyserPosition();
    if (position.statut === 'vide' && !localisationRefusee) {
      try {
        await remplirPositionActuelle({ silencieux: true });
      } catch (err) {
        // Le message est affiché dans le statut de localisation.
      }
      position = analyserPosition();
    }
    if (position.statut !== 'ok') {
      Toast.error(position.message);
      return null;
    }
    return position;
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

    const coordonnees = await assurerPosition();
    if (!coordonnees) return;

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
    ajouterCoordonnees(form, coordonnees);
    if (state.photoSelectionnee) {
      form.append('photo', await Photo.compresser(state.photoSelectionnee));
    }

    const bouton = $('#save-profil');
    bouton.disabled = true;

    try {
      const reponse = await Api.update(Endpoints.modifierPharmacie, form);
      if (reponse && reponse.success === false) {
        throw new ApiError(reponse.message || 'Enregistrement impossible', 400);
      }

      reinitialiserPhotoSelectionnee();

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
    const coordonnees = await assurerPosition();
    if (!coordonnees) return;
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
    ajouterCoordonnees(form, coordonnees);
    if (state.photoSelectionnee) {
      form.append('photo', await Photo.compresser(state.photoSelectionnee));
    }

    const bouton = $('#save-profil');
    bouton.disabled = true;

    try {
      const reponse = await Api.send(Endpoints.ajouterPharmacie, form);
      if (reponse && reponse.success === false) {
        throw new ApiError(reponse.message || 'Création impossible', 400);
      }

      reinitialiserPhotoSelectionnee();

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
    if (!state.photoSelectionnee) {
      Toast.warning('Sélectionnez d\'abord une photo.');
      return;
    }
    if (!state.pharmacie) {
      Toast.warning('Enregistrez d\'abord votre pharmacie avant de publier une photo.');
      return;
    }

    /* La mise à jour de la photo passe par la route de modification : elle est
       protégée par le contrôle de propriété et accepte les champs optionnels
       (ici, uniquement `photo`). */
    const form = new FormData();
    form.append('code_pharmacie', state.pharmacie.code_pharmacie);
    form.append('photo', await Photo.compresser(state.photoSelectionnee));

    const bouton = $('#photo-upload');
    bouton.disabled = true;

    try {
      const reponse = await Api.update(Endpoints.modifierPharmacie, form);
      if (reponse && reponse.success === false) {
        throw new ApiError(reponse.message || 'Upload impossible', 400);
      }
      reinitialiserPhotoSelectionnee();
      await chargerProfil();
      renderProfil();
      renderAccueil();
      Toast.success('Photo mise à jour avec succès.');
    } catch (err) {
      const message = err.message || "L'envoi de la photo a échoué.";
      afficherErreurPhoto(message);
      Toast.error(message);
    } finally {
      bouton.disabled = false;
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
      const refreshToken = Session.refreshToken();
      if (refreshToken) {
        try {
          await Api.post(Endpoints.deconnexion, { refresh_token: refreshToken });
        } catch (err) {
          /* La révocation serveur est un plus : la session locale est effacée
             même en cas d'incident réseau. */
        }
      }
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

    $('#photo-input').addEventListener('change', (event) => {
      const fichier = event.target.files && event.target.files[0];
      if (!fichier) {
        reinitialiserPhotoSelectionnee();
        return;
      }
      const controle = Photo.valider(fichier);
      if (!controle.ok) {
        afficherErreurPhoto(controle.message);
        reinitialiserPhotoSelectionnee();
        return;
      }
      afficherErreurPhoto('');
      state.photoSelectionnee = fichier;
      afficherApercuPhoto(fichier);
      $('#photo-upload').hidden = !state.pharmacie;
    });
    $('#photo-upload').addEventListener('click', publierPhoto);
    $('#btn-position').addEventListener('click', () => {
      remplirPositionActuelle().catch(() => {});
    });

    ['latitude', 'longitude'].forEach((id) => {
      const champ = $('#' + id);
      if (!champ) return;
      champ.addEventListener('input', () => {
        majPositionSaisie();
      });
    });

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
