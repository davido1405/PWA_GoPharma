<?php
/**
 * GoPharma — espace pharmacie.
 * Page servie en PHP : elle peut interroger directement la base locale
 * via config/app.php (bascule local / production).
 */
require_once __DIR__ . '/config/app.php';
?>
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Tableau de bord — GoPharma Espace pharmacie</title>
  <link rel="icon" type="image/png" href="<?= asset_url('assets/img/logo-icone.png') ?>" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="<?= asset_url('assets/css/app.css') ?>" />
  <link rel="manifest" href="<?= asset_url('manifest.webmanifest') ?>" />
  <meta name="theme-color" content="#1B8A5A" />
  <meta name="gopharma-config" content="<?= config_frontend() ?>" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <link rel="apple-touch-icon" href="<?= asset_url('assets/img/icon-192.png') ?>" />
</head>
<body class="min-h-screen bg-slate-50">
  <div id="sidebar-overlay" class="fixed inset-0 z-40 hidden bg-slate-900/40 backdrop-blur-sm lg:hidden"></div>

  <aside id="sidebar"
         class="fixed inset-y-0 left-0 z-50 flex w-72 -translate-x-full flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0">
    <div class="flex h-20 items-center justify-between px-6">
      <a href="/">
        <img src="<?= asset_url('assets/img/logo.png') ?>" alt="GoPharma" class="h-11 w-auto" />
      </a>
      <button id="sidebar-close" type="button" class="rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden" aria-label="Fermer le menu">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" class="h-5 w-5"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
      </button>
    </div>

    <div class="px-4">
      <div class="rounded-2xl bg-slate-50 p-4">
        <div class="flex items-center gap-3">
          <span id="user-avatar" class="flex h-11 w-11 items-center justify-center rounded-full bg-brand-800 text-sm font-bold text-white">GP</span>
          <div class="min-w-0">
            <p id="user-name" class="truncate text-sm font-semibold text-slate-900">Chargement</p>
            <p class="text-xs text-slate-500">Gérant de pharmacie</p>
          </div>
        </div>
      </div>
    </div>

    <nav class="mt-6 flex-1 space-y-1 overflow-y-auto px-4 pb-6">
      <p class="px-3 pb-2 text-[11px] font-bold uppercase tracking-[.14em] text-slate-400">Pilotage</p>
      <a href="#/accueil" data-nav="accueil" class="sidebar-link">
        <span data-icon="home"></span> Accueil
      </a>
      <a href="#/profil" data-nav="profil" class="sidebar-link">
        <span data-icon="building"></span> Profil pharmacie
      </a>

      <p class="px-3 pb-2 pt-6 text-[11px] font-bold uppercase tracking-[.14em] text-slate-400">Compte</p>
      <button id="logout-btn" type="button" class="sidebar-link w-full text-red-600 hover:bg-red-50 hover:text-red-700">
        <span data-icon="logout"></span> Déconnexion
      </button>
    </nav>
  </aside>

  <div class="lg:pl-72">
    <header class="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div class="flex h-16 items-center gap-4 px-4 sm:px-6 lg:h-20 lg:px-8">
        <button id="sidebar-open" type="button" class="rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden" aria-label="Ouvrir le menu">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" class="h-5 w-5"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"/></svg>
        </button>

        <img src="<?= asset_url('assets/img/logo.png') ?>" alt="GoPharma" class="h-9 w-auto lg:hidden" />

        <div class="hidden lg:block">
          <h1 id="page-title" class="text-lg font-semibold text-slate-900">Accueil</h1>
          <p id="page-subtitle" class="text-xs text-slate-500">Vue d'ensemble de votre pharmacie</p>
        </div>

        <div class="ml-auto flex items-center gap-3">
          <button id="topbar-logout" type="button" class="hidden rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 sm:block" aria-label="Se déconnecter">
            <span data-icon="logout"></span>
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <section data-view="accueil" class="hidden space-y-6">
        <div>
          <p class="eyebrow">Espace pharmacie</p>
          <h2 class="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Bienvenue, <span data-field="prenom-gerant">Gérant</span>
          </h2>
          <p class="mt-1 text-sm text-slate-500" data-field="aujourdhui"></p>
        </div>

        <div class="card overflow-hidden">
          <div class="flex flex-col gap-5 bg-gradient-to-r from-brand-800 to-brand-600 p-6 sm:flex-row sm:items-center">
            <img data-field="pharmacie-photo" src="" alt=""
                 class="hidden h-20 w-20 rounded-2xl object-cover ring-2 ring-white/40" />
            <span data-field="pharmacie-photo-placeholder"
                  class="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-2 ring-white/20">
              <span data-icon="building" class="h-9 w-9"></span>
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm text-brand-100">Votre établissement</p>
              <p class="truncate text-xl font-bold text-white" data-field="pharmacie-nom">Chargement…</p>
              <p class="mt-1 truncate text-sm text-brand-100" data-field="pharmacie-adresse">—</p>
            </div>
            <span data-field="garde-chip" class="chip self-start bg-white/15 text-white sm:self-auto">Hors garde</span>
          </div>
          <div class="grid gap-px bg-slate-100 sm:grid-cols-3">
            <div class="bg-white p-5">
              <p class="stat-label">Téléphone</p>
              <p class="mt-1 truncate text-sm font-semibold text-slate-900" data-field="pharmacie-tel">—</p>
            </div>
            <div class="bg-white p-5">
              <p class="stat-label">E-mail</p>
              <p class="mt-1 truncate text-sm font-semibold text-slate-900" data-field="pharmacie-email">—</p>
            </div>
            <div class="bg-white p-5">
              <p class="stat-label">Statut</p>
              <p class="mt-1 truncate text-sm font-semibold text-slate-900" data-field="pharmacie-statut">—</p>
            </div>
          </div>
        </div>

        <div id="accueil-creation" class="hidden flex-col gap-4 rounded-2xl border border-accent-200 bg-accent-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex items-start gap-3">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-accent-600">
              <span data-icon="plus" class="h-5 w-5"></span>
            </span>
            <div>
              <p class="text-base font-semibold text-slate-900">Créez le profil de votre pharmacie</p>
              <p class="mt-1 text-sm text-slate-600">
                Nom, adresse, horaires et assurances : complétez votre fiche pour être trouvé par les patients.
              </p>
            </div>
          </div>
          <a href="#/profil" class="btn-accent shrink-0">Créer ma pharmacie</a>
        </div>

        <div class="grid gap-4">
          <div class="card p-5">
            <div class="flex items-center justify-between">
              <p class="stat-label">Assurances</p>
              <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><span data-icon="shield" class="h-5 w-5"></span></span>
            </div>
            <p class="stat-value mt-3" data-stat="assurances">-</p>
            <p class="mt-1 text-xs text-slate-500">acceptées</p>
          </div>
        </div>

        <div class="grid gap-4">
          <button type="button" data-action="go" data-target="#/profil" class="card group flex items-center gap-3 p-4 text-left transition hover:border-brand-200">
            <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600"><span data-icon="cog" class="h-5 w-5"></span></span>
            <span>
              <span class="block text-sm font-semibold text-slate-900">Modifier le profil</span>
              <span class="block text-xs text-slate-500">Horaires et assurances</span>
            </span>
          </button>
        </div>
      </section>

      <section data-view="profil" class="hidden space-y-6">
        <div>
          <p class="eyebrow">Espace profil</p>
          <h2 class="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">Profil de votre pharmacie</h2>
          <p class="mt-1 text-sm text-slate-500">
            Gardez vos informations à jour pour que vos patients trouvent toujours des données exactes.
          </p>
        </div>

        <div id="profil-creation" class="hidden rounded-2xl border border-accent-200 bg-accent-50 p-5">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div class="flex items-start gap-3">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-accent-600">
                <span data-icon="plus" class="h-5 w-5"></span>
              </span>
              <div>
                <h3 class="text-base font-semibold text-slate-900">Vous n'avez pas encore de pharmacie</h3>
                <p class="mt-1 text-sm text-slate-600">
                  Renseignez les informations ci-dessous pour créer le profil de votre
                  pharmacie et apparaître dans les recherches des patients.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div class="grid gap-6 lg:grid-cols-3">
          <div id="garde-carte" class="card flex flex-col gap-4 p-6 lg:col-span-1">
            <div class="flex items-start justify-between gap-4">
              <div>
                <h3 class="text-base font-semibold text-slate-900">Pharmacie de garde</h3>
                <p class="mt-1 text-sm text-slate-500" data-field="garde-libelle">
                  Activez le mode garde pour être visible en priorité.
                </p>
              </div>
              <span data-icon="moon" class="h-6 w-6 shrink-0 text-brand-700"></span>
            </div>
            <div class="flex rounded-xl bg-slate-100 p-1">
              <button type="button" data-garde="1" class="flex-1 rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 transition">Activé</button>
              <button type="button" data-garde="0" class="flex-1 rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 transition">Désactivé</button>
            </div>
            <p class="text-xs text-slate-400" data-field="garde-maj">Dernière mise à jour : —</p>
          </div>

          <div class="card p-6 lg:col-span-2">
            <h3 class="flex items-center gap-2 text-base font-semibold text-slate-900">
              <span data-icon="photo" class="h-5 w-5 text-brand-700"></span>
              Photo de la pharmacie
            </h3>
            <div class="mt-4 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div class="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50">
                <img id="photo-preview" src="" alt="" class="hidden h-full w-full object-cover" />
                <span id="photo-placeholder" data-icon="photo" class="h-8 w-8 text-slate-400"></span>
              </div>
              <div class="flex flex-wrap gap-3">
                <label class="btn-accent cursor-pointer">
                  Choisir une photo
                  <input id="photo-input" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" />
                </label>
                <button id="photo-upload" type="button" class="btn-ghost" hidden>Publier la photo</button>
              </div>
            </div>
            <p id="photo-error" class="mt-3 hidden text-xs font-medium text-red-600"></p>
            <p class="mt-3 text-xs text-slate-400">Formats acceptés : JPG, PNG ou WEBP. Taille maximale : 5 Mo.</p>
          </div>
        </div>

        <div class="grid gap-6 lg:grid-cols-2">
          <div class="card p-6">
            <h3 class="flex items-center gap-2 text-base font-semibold text-slate-900">
              <span data-icon="info" class="h-5 w-5 text-brand-700"></span>
              Informations de base
            </h3>
            <form id="profil-form" class="mt-5 space-y-4">
              <div>
                <label class="label" for="nom-pharmacie">Nom de la pharmacie</label>
                <input id="nom-pharmacie" class="input" type="text" placeholder="Nom pharmacie" />
              </div>
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="label" for="ville">Ville</label>
                  <input id="ville" class="input" type="text" placeholder="Ville pharmacie" />
                </div>
                <div>
                  <label class="label" for="telephone">Téléphone</label>
                  <input id="telephone" class="input" type="tel" placeholder="Contact pharmacie" />
                </div>
              </div>
              <div>
                <label class="label" for="adresse">Adresse</label>
                <input id="adresse" class="input" type="text" placeholder="Adresse pharmacie" />
              </div>
              <div>
                <label class="label" for="email">E-mail</label>
                <input id="email" class="input" type="email" placeholder="E-mail pharmacie" />
              </div>
              <div>
                <div class="flex items-center justify-between gap-3">
                  <p class="label">Localisation GPS</p>
                  <button id="btn-position" type="button" class="text-xs font-semibold text-brand-700 hover:text-brand-800">
                    Utiliser ma position actuelle
                  </button>
                </div>
                <div class="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label class="label" for="latitude">Latitude</label>
                    <input id="latitude" class="input" type="number" step="any" min="-90" max="90" placeholder="Ex. 5.35995" />
                  </div>
                  <div>
                    <label class="label" for="longitude">Longitude</label>
                    <input id="longitude" class="input" type="number" step="any" min="-180" max="180" placeholder="Ex. -4.00826" />
                  </div>
                </div>
                <p id="position-statut" class="mt-1.5 text-xs text-slate-500" aria-live="polite">
                  Position de la pharmacie — récupérée automatiquement depuis votre appareil.
                </p>
                <p class="mt-1 text-xs text-slate-400">
                  Aide les patients à vous localiser sur la carte.
                  <a id="lien-position" class="font-semibold text-brand-700 hover:text-brand-800" href="#" target="_blank" rel="noopener" hidden>Vérifier sur Google Maps</a>
                </p>
              </div>
            </form>
          </div>

          <div class="card p-6">
            <h3 class="flex items-center gap-2 text-base font-semibold text-slate-900">
              <span data-icon="clock" class="h-5 w-5 text-brand-700"></span>
              Horaires d'ouverture
            </h3>

            <div class="mt-5 space-y-4">
              <div class="rounded-xl bg-slate-50 p-4">
                <p class="text-sm font-semibold text-slate-700">Lundi – Vendredi</p>
                <div class="mt-2 flex items-center gap-3">
                  <input id="h-sem-ouverture" type="time" class="input" />
                  <span class="text-sm text-slate-400">à</span>
                  <input id="h-sem-fermeture" type="time" class="input" />
                </div>
              </div>

              <div class="rounded-xl bg-slate-50 p-4">
                <p class="text-sm font-semibold text-slate-700">Samedi</p>
                <div class="mt-2 flex items-center gap-3">
                  <input id="h-sam-ouverture" type="time" class="input" />
                  <span class="text-sm text-slate-400">à</span>
                  <input id="h-sam-fermeture" type="time" class="input" />
                </div>
              </div>

              <div class="rounded-xl bg-slate-50 p-4">
                <div class="flex items-center justify-between gap-4">
                  <p class="text-sm font-semibold text-accent-600">Ouvert le dimanche</p>
                  <label class="relative inline-flex cursor-pointer items-center">
                    <input id="ouvert-dimanche" type="checkbox" class="peer sr-only" />
                    <span class="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-brand-700"></span>
                    <span class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition peer-checked:translate-x-5"></span>
                  </label>
                </div>
                <div id="dimanche-horaires" class="mt-3 hidden">
                  <div class="flex items-center gap-3">
                    <input id="h-dim-ouverture" type="time" class="input" />
                    <span class="text-sm text-slate-400">à</span>
                    <input id="h-dim-fermeture" type="time" class="input" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card p-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h3 class="flex items-center gap-2 text-base font-semibold text-slate-900">
              <span data-icon="shield" class="h-5 w-5 text-brand-700"></span>
              Assurances acceptées
            </h3>
            <p class="text-sm text-slate-500" data-field="assurances-count">0 assurance(s) sélectionnée(s)</p>
          </div>
          <div id="assurances-list" class="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <div class="skeleton h-12"></div>
            <div class="skeleton h-12"></div>
            <div class="skeleton h-12"></div>
          </div>
        </div>

        <div class="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <a href="#/accueil" class="btn-ghost">Annuler</a>
          <button id="save-profil" type="button" class="btn-primary btn-lg">
            <span data-icon="check" class="h-4 w-4"></span>
            <span id="save-profil-label">Enregistrer les modifications</span>
          </button>
        </div>
      </section>
    </main>

    <footer class="border-t border-slate-200 bg-white">
      <div class="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <p>&copy; <span id="year"></span> GoPharma — Espace pharmacie</p>
        <nav class="flex flex-wrap items-center justify-center gap-2" aria-label="Navigation publique">
          <a href="pharmacies" class="btn-nav">Pharmacies</a>
          <a href="connexion" class="btn-primary">Espace pharmacie</a>
        </nav>
      </div>
    </footer>
  </div>

  <script src="<?= asset_url('assets/js/config.js') ?>"></script>
  <script src="<?= asset_url('assets/js/ui.js') ?>"></script>
  <script src="<?= asset_url('assets/js/api.js') ?>"></script>
  <script src="<?= asset_url('assets/js/localisation.js') ?>"></script>
  <script src="<?= asset_url('assets/js/dashboard.js') ?>"></script>
  <script src="<?= asset_url('assets/js/pwa.js') ?>"></script>
</body>
</html>
