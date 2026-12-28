/* Localisation de la pharmacie : validation et récupération de la position.
 *
 * Les coordonnées enregistrées doivent correspondre à une pharmacie en
 * Côte d'Ivoire. La géolocalisation du navigateur fournit une position
 * exploitable sur téléphone comme sur ordinateur (après autorisation).
 */

(function (global) {
  'use strict';

  /* Emprise large de la Côte d'Ivoire (latitude ~4,3 à 10,7 ; longitude ~-8,6 à -2,5). */
  const ZONE_CI = {
    latitudeMin: 4.0,
    latitudeMax: 11.0,
    longitudeMin: -9.0,
    longitudeMax: -2.0,
  };

  function estVide(valeur) {
    return (
      valeur === undefined ||
      valeur === null ||
      String(valeur).trim() === ''
    );
  }

  /* Analyse une saisie de coordonnées.
     Retourne { statut, message, latitude, longitude } avec statut parmi :
     'vide', 'incomplet', 'invalide', 'inverse', 'hors-zone', 'ok'. */
  function analyser(latitudeBrute, longitudeBrute) {
    const latVide = estVide(latitudeBrute);
    const lonVide = estVide(longitudeBrute);

    if (latVide && lonVide) {
      return {
        statut: 'vide',
        message:
          'Position requise : autorisez la localisation de votre appareil pour remplir les coordonnées.',
      };
    }
    if (latVide || lonVide) {
      return {
        statut: 'incomplet',
        message: 'Renseignez la latitude ET la longitude (ou utilisez votre position actuelle).',
      };
    }

    const latitude = Number(String(latitudeBrute).trim());
    const longitude = Number(String(longitudeBrute).trim());
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return {
        statut: 'invalide',
        message: 'Coordonnées GPS invalides.',
      };
    }

    if (latitude === 0 && longitude === 0) {
      return {
        statut: 'hors-zone',
        message:
          'Coordonnées GPS non renseignées (0,0). Utilisez « Ma position actuelle ».',
      };
    }

    if (
      latitude < ZONE_CI.latitudeMin ||
      latitude > ZONE_CI.latitudeMax ||
      longitude < ZONE_CI.longitudeMin ||
      longitude > ZONE_CI.longitudeMax
    ) {
      const inversees =
        latitude >= ZONE_CI.longitudeMin &&
        latitude <= ZONE_CI.longitudeMax &&
        longitude >= ZONE_CI.latitudeMin &&
        longitude <= ZONE_CI.latitudeMax;
      if (inversees) {
        return {
          statut: 'inverse',
          message: 'Latitude et longitude semblent inversées. Corrigez-les ou utilisez votre position actuelle.',
        };
      }
      return {
        statut: 'hors-zone',
        message:
          "Cette position n'est pas en Côte d'Ivoire. Utilisez la position de la pharmacie.",
      };
    }

    return {
      statut: 'ok',
      latitude,
      longitude,
      message: 'Position valide.',
    };
  }

  function formater(valeur) {
    return Number(valeur).toFixed(6);
  }

  function messageErreurGeo(error) {
    const code = error && error.code;
    if (code === 1) {
      return 'Localisation refusée. Autorisez l\'accès à la position dans le navigateur puis réessayez.';
    }
    if (code === 2) {
      return 'Position indisponible. Vérifiez que la localisation de l\'appareil est activée puis réessayez.';
    }
    if (code === 3) {
      return 'La récupération de la position a expiré. Réessayez ou autorisez la localisation.';
    }
    return 'Impossible de récupérer votre position. Autorisez la localisation puis réessayez.';
  }

  /* Récupère la position actuelle de l'appareil. En cas de délai dépassé en
     haute précision (fréquent sur ordinateur), réessaie en précision réseau. */
  function positionActuelle() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("La géolocalisation n'est pas disponible sur ce navigateur."));
        return;
      }

      const echec = (error) => reject(new Error(messageErreurGeo(error)));

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          if (error && error.code === 3) {
            navigator.geolocation.getCurrentPosition(
              (position) => {
                resolve({
                  latitude: position.coords.latitude,
                  longitude: position.coords.longitude,
                });
              },
              echec,
              { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 }
            );
            return;
          }
          echec(error);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    });
  }

  function lienGoogleMaps(latitude, longitude) {
    return (
      'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(String(latitude) + ',' + String(longitude))
    );
  }

  global.Localisation = {
    ZONE_CI,
    analyser,
    formater,
    positionActuelle,
    lienGoogleMaps,
  };
})(window);
