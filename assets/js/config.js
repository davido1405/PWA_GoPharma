/* Paramètres globaux de l'espace pharmacie.
 *
 * Les valeurs sont exposées par la page PHP via la balise meta
 * <meta name="gopharma-config" content="..."> lue ci-dessous (aucun script
 * inline, compatible CSP stricte) :
 *   env     : 'local' (API Node locale) ou 'prod' (API distante)
 *   apiBase : base des routes API — toujours '/api' en production
 *   debug   : drapeau de débogage
 * En file:// (hors serveur), on retombe sur l'API distante.
 * window.GOPHARMA_CONFIG reste prioritaire s'il est défini (rétrocompatibilité
 * et tests).
 */

const REMOTE_API = "https://apiassureappci-production-7708.up.railway.app/api";

function lireConfigInjectee() {
  if (typeof document === "undefined") return {};
  const balise = document.querySelector('meta[name="gopharma-config"]');
  if (!balise || !balise.content) return {};
  try {
    const lue = JSON.parse(balise.content);
    return lue && typeof lue === "object" ? lue : {};
  } catch (err) {
    return {};
  }
}

const GOPHARMA_CONFIG = Object.assign(
  {},
  lireConfigInjectee(),
  (typeof window !== "undefined" && window.GOPHARMA_CONFIG) || {}
);

const CONFIG = {
  ENV: GOPHARMA_CONFIG.env || "local",
  /* En production, l'API est appelée directement en HTTPS ; en local, sur
     l'API Node du poste. */
  API_BASE_URL:
    GOPHARMA_CONFIG.apiBase ||
    (typeof window !== "undefined" && window.location.protocol === "file:"
      ? REMOTE_API
      : "/api"),
  SESSION_KEY: "gopharma.pharmacie.session",
  TYPE_GERANT: "Gestionnaire de pharmacie",
};
