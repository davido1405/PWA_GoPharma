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
  <title>GoPharma — Votre pharmacie, simplement</title>
  <meta name="description" content="GoPharma accompagne les gérants de pharmacie : profil, horaires, garde et assurances acceptées dans une interface claire, utile au quotidien pour vous comme pour vos patients." />
  <link rel="icon" type="image/png" href="<?= asset_url('assets/img/logo-icone.png') ?>" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="<?= asset_url('assets/css/app.css') ?>" />
  <link rel="manifest" href="<?= asset_url('manifest.webmanifest') ?>" />
  <meta name="theme-color" content="#1B8A5A" />
  <meta name="gopharma-config" content="<?= config_frontend() ?>" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <link rel="apple-touch-icon" href="<?= asset_url('assets/img/icon-192.png') ?>" />
</head>
<body class="bg-white">
  <header class="sticky top-0 z-50 border-b border-slate-200/70 bg-white/85 backdrop-blur">
    <div class="container-page flex h-20 items-center justify-between gap-6">
      <a href="/" id="header-logo" class="flex items-center">
        <img src="<?= asset_url('assets/img/logo.png') ?>" alt="GoPharma" class="h-11 w-auto" />
      </a>

      <nav class="hidden items-center gap-1 xl:flex" aria-label="Navigation principale">
        <a href="#pour-vous" class="btn-nav px-3">Pour vous</a>
        <a href="#fonctionnalites" class="btn-nav px-3">Fonctionnalités</a>
        <a href="#fonctionnement" class="btn-nav px-3">Fonctionnement</a>
        <a href="#faq" class="btn-nav px-3">Questions</a>
        <a href="pharmacies" class="btn-nav px-3">Pharmacies</a>
      </nav>

      <div class="flex items-center gap-2">
        <button type="button" class="btn-nav hidden px-3 xl:inline-flex" data-share-site>Partager le site</button>
        <a href="inscription" class="btn-nav hidden px-3 xl:inline-flex">Créer un compte</a>
        <a href="connexion" class="btn-primary hidden sm:inline-flex">Espace pharmacie</a>
        <button id="nav-toggle" type="button" class="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 p-2.5 text-slate-600 xl:hidden" aria-label="Ouvrir le menu">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" class="h-5 w-5"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"/></svg>
        </button>
      </div>
    </div>

    <div id="nav-mobile" class="hidden border-t border-slate-100 bg-white xl:hidden">
      <div class="container-page flex flex-col gap-2 py-4">
        <a href="#pour-vous" class="btn-nav w-full justify-start">Pour vous</a>
        <a href="#fonctionnalites" class="btn-nav w-full justify-start">Fonctionnalités</a>
        <a href="#fonctionnement" class="btn-nav w-full justify-start">Fonctionnement</a>
        <a href="#faq" class="btn-nav w-full justify-start">Questions</a>
        <a href="pharmacies" class="btn-nav w-full justify-start">Pharmacies</a>
        <a href="inscription" class="btn-nav w-full justify-start">Créer un compte</a>
        <a href="connexion" class="btn-primary mt-1 w-full">Espace pharmacie</a>
      </div>
    </div>
  </header>

  <main>
    <section class="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-white">
      <div class="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-accent-100/70 blur-3xl"></div>
      <div class="pointer-events-none absolute -left-40 top-40 h-96 w-96 rounded-full bg-brand-100 blur-3xl"></div>

      <div class="container-page grid items-center gap-14 py-16 lg:grid-cols-2 lg:py-24">
        <div class="animate-fadeUp">
          <span class="eyebrow">La pharmacie idéale, partout en Côte d'Ivoire</span>
          <h1 class="mt-4 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem]">
            Gérez votre pharmacie,<br class="hidden sm:block" />
            <span class="text-brand-800">et soyez trouvé au bon moment.</span>
          </h1>
          <p class="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
            Profil, horaires, assurances acceptées et statut de garde : tout ce que vos
            patients cherchent, réuni dans un espace simple à tenir à jour. Vous gardez
            le contrôle, ils gagnent du temps.
          </p>

          <div class="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="inscription" class="btn-primary btn-lg">
              Créer mon espace
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="h-4 w-4"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"/></svg>
            </a>
            <a href="pharmacies" class="btn-ghost btn-lg">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" class="h-5 w-5 text-brand-700"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"/></svg>
              Trouver une pharmacie
            </a>
          </div>

          <ul class="mt-8 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
            <li class="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="h-4 w-4 shrink-0 text-brand-500"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              Prêt en 3 minutes
            </li>
            <li class="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="h-4 w-4 shrink-0 text-brand-500"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              Sur mobile et ordinateur
            </li>
            <li class="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="h-4 w-4 shrink-0 text-brand-500"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              Informations visibles immédiatement
            </li>
            <li class="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="h-4 w-4 shrink-0 text-brand-500"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              Pensé pour le quotidien du gérant
            </li>
          </ul>
        </div>

        <div class="relative animate-fadeUp pb-6">
          <div class="card overflow-hidden">
            <div class="flex items-center justify-between gap-4 bg-brand-800 px-6 py-5">
              <div class="flex min-w-0 items-center gap-3">
                <span class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/15 text-white">
                  <img src="<?= asset_url('assets/img/logo-icone.png') ?>" alt="" class="h-7 w-7" />
                </span>
                <div class="min-w-0">
                  <p class="truncate text-sm font-semibold text-white">Pharmacie de la Paix</p>
                  <p class="truncate text-xs text-brand-200">Cocody, Abidjan</p>
                </div>
              </div>
              <span class="chip shrink-0 bg-accent-500 text-white">De garde</span>
            </div>

            <div class="space-y-4 p-6">
              <div class="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" class="h-5 w-5"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21"/></svg>
                </span>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="stat-label">Profil pharmacie</p>
                    <span class="chip bg-brand-50 text-brand-700">À jour</span>
                  </div>
                  <p class="mt-1 text-sm font-semibold text-slate-900">08:30 – 21:30 en semaine</p>
                  <p class="text-xs text-slate-500">Rue des Jardins • +225 07 00 00 00 00</p>
                </div>
              </div>

              <div class="rounded-xl border border-slate-200 p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <p class="stat-label">Assurances acceptées</p>
                  <span class="text-xs font-medium text-slate-500">5 prises en charge</span>
                </div>
                <div class="mt-2 flex flex-wrap gap-2">
                  <span class="chip bg-brand-50 text-brand-700">CNPS</span>
                  <span class="chip bg-brand-50 text-brand-700">NIMBA</span>
                  <span class="chip bg-brand-50 text-brand-700">ALLIANCE</span>
                  <span class="chip bg-slate-100 text-slate-600">+2</span>
                </div>
              </div>

              <div class="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                <div class="flex min-w-0 items-center gap-3">
                  <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-500">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" class="h-5 w-5"><path stroke-linecap="round" stroke-linejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"/></svg>
                  </span>
                  <div class="min-w-0">
                    <p class="stat-label">Statut de garde</p>
                    <p class="mt-0.5 text-sm font-semibold text-slate-900">Visible en priorité par les patients</p>
                  </div>
                </div>
                <span class="chip shrink-0 bg-accent-500 text-white">Active</span>
              </div>
            </div>
          </div>

          <div class="card absolute -bottom-2 -left-4 hidden w-64 p-4 sm:block">
            <div class="flex items-center gap-3">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" class="h-5 w-5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"/></svg>
              </span>
              <div class="min-w-0">
                <p class="text-xs text-slate-500">Vos patients vous trouvent</p>
                <p class="text-sm font-semibold text-slate-900">en quelques secondes</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="border-y border-slate-100 bg-slate-50/60">
      <div class="container-page grid grid-cols-2 gap-6 py-8 text-center sm:grid-cols-4">
        <div class="min-w-0">
          <p class="break-words text-xl font-bold text-brand-800 sm:text-2xl">Abidjan</p>
          <p class="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">Bouaké • Yamoussoukro • San-Pédro</p>
        </div>
        <div class="min-w-0">
          <p class="break-words text-xl font-bold text-brand-800 sm:text-2xl">24/7</p>
          <p class="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">Gardes consultables</p>
        </div>
        <div class="min-w-0">
          <p class="break-words text-xl font-bold text-brand-800 sm:text-2xl">3 minutes</p>
          <p class="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">Pour créer votre espace</p>
        </div>
        <div class="min-w-0">
          <p class="break-words text-xl font-bold text-brand-800 sm:text-2xl">Gratuit</p>
          <p class="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">Accès pour les gérants</p>
        </div>
      </div>
    </section>

    <section id="pour-vous" class="py-20 lg:py-28">
      <div class="container-page">
        <div class="mx-auto max-w-2xl text-center">
          <span class="eyebrow">Pensé pour vous</span>
          <h2 class="section-title mt-3">Simple pour vous. Précieux pour vos patients.</h2>
          <p class="mt-4 text-lg text-slate-600">
            Que vous teniez votre officine ou cherchiez une pharmacie, GoPharma va à
            l'essentiel : la bonne information, au bon endroit.
          </p>
        </div>

        <div class="mt-14 grid gap-6 lg:grid-cols-2">
          <div class="card flex flex-col p-7 sm:p-8">
            <span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" class="h-6 w-6"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/></svg>
            </span>
            <h3 class="mt-5 text-2xl font-bold text-slate-900">Vous gérez votre pharmacie</h3>
            <p class="mt-3 text-sm leading-relaxed text-slate-600">
              Moins de saisie, plus de clarté : tout ce qui compte pour vos patients se
              met à jour depuis un seul espace, sans compétence technique.
            </p>
            <ul class="mt-6 space-y-3 text-sm text-slate-600">
              <li class="flex items-start gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="mt-0.5 h-4 w-4 shrink-0 text-brand-500"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
                Un profil à jour : photo, adresse, contacts et horaires
              </li>
              <li class="flex items-start gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="mt-0.5 h-4 w-4 shrink-0 text-brand-500"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
                La garde signalée en un geste, visible en priorité
              </li>
              <li class="flex items-start gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="mt-0.5 h-4 w-4 shrink-0 text-brand-500"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
                Les assurances acceptées affichées sans ambiguïté
              </li>
              <li class="flex items-start gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="mt-0.5 h-4 w-4 shrink-0 text-brand-500"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
                Une présence claire dans l'annuaire GoPharma
              </li>
            </ul>
            <div class="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="inscription" class="btn-primary">Créer mon espace</a>
              <a href="connexion" class="btn-ghost">Accéder à mon espace</a>
            </div>
          </div>

          <div class="relative flex flex-col overflow-hidden rounded-2xl bg-brand-800 p-7 text-white shadow-pop sm:p-8">
            <div class="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-600/60 blur-3xl"></div>
            <div class="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-accent-500/20 blur-3xl"></div>
            <span class="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-accent-300">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" class="h-6 w-6"><path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"/></svg>
            </span>
            <h3 class="relative mt-5 text-2xl font-bold">Vous cherchez une pharmacie</h3>
            <p class="relative mt-3 text-sm leading-relaxed text-brand-100">
              Trouvez rapidement une officine autour de vous et sachez, avant de vous
              déplacer, ce qu'elle propose.
            </p>
            <ul class="relative mt-6 space-y-3 text-sm text-brand-100">
              <li class="flex items-start gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="mt-0.5 h-4 w-4 shrink-0 text-accent-300"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
                Des pharmacies proches de votre position
              </li>
              <li class="flex items-start gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="mt-0.5 h-4 w-4 shrink-0 text-accent-300"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
                Le statut de garde mis en évidence
              </li>
              <li class="flex items-start gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="mt-0.5 h-4 w-4 shrink-0 text-accent-300"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
                Les assurances acceptées et les horaires
              </li>
              <li class="flex items-start gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="mt-0.5 h-4 w-4 shrink-0 text-accent-300"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
                Un accès simple depuis votre téléphone
              </li>
            </ul>
            <div class="relative mt-8">
              <a href="pharmacies" class="btn btn-lg bg-white text-brand-800 hover:bg-brand-50">
                Trouver une pharmacie
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="h-4 w-4"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"/></svg>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="fonctionnalites" class="border-y border-slate-100 bg-slate-50/60 py-20 lg:py-28">
      <div class="container-page">
        <div class="mx-auto max-w-2xl text-center">
          <span class="eyebrow">Fonctionnalités</span>
          <h2 class="section-title mt-3">Tout ce dont votre officine a besoin</h2>
          <p class="mt-4 text-lg text-slate-600">
            Trois essentiels pensés pour le quotidien du gérant, du maintien du profil au
            suivi des gardes et des assurances acceptées.
          </p>
        </div>

        <div class="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <article class="card p-6 transition hover:-translate-y-1 hover:border-brand-200">
            <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" class="h-6 w-6"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21"/></svg>
            </span>
            <h3 class="mt-5 text-lg font-semibold text-slate-900">Profil à jour</h3>
            <p class="mt-2 text-sm leading-relaxed text-slate-600">
              Photo, nom, adresse, contacts et horaires d'ouverture : vos patients trouvent
              toujours une information exacte.
            </p>
            <p class="mt-4 text-xs font-semibold uppercase tracking-wide text-brand-700">Vos patients savent où et quand venir.</p>
          </article>

          <article class="card p-6 transition hover:-translate-y-1 hover:border-brand-200">
            <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-50 text-accent-500">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" class="h-6 w-6"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z"/></svg>
            </span>
            <h3 class="mt-5 text-lg font-semibold text-slate-900">Mode garde</h3>
            <p class="mt-2 text-sm leading-relaxed text-slate-600">
              Activez ou désactivez le statut « pharmacie de garde » en un geste pour être
              visible en priorité.
            </p>
            <p class="mt-4 text-xs font-semibold uppercase tracking-wide text-brand-700">Une information claire, même le soir.</p>
          </article>

          <article class="card p-6 transition hover:-translate-y-1 hover:border-brand-200">
            <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" class="h-6 w-6"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"/></svg>
            </span>
            <h3 class="mt-5 text-lg font-semibold text-slate-900">Assurances acceptées</h3>
            <p class="mt-2 text-sm leading-relaxed text-slate-600">
              Sélectionnez les compagnies prises en charge pour informer vos patients avant
              leur venue.
            </p>
            <p class="mt-4 text-xs font-semibold uppercase tracking-wide text-brand-700">Moins de doute avant de se déplacer.</p>
          </article>
        </div>
      </div>
    </section>

    <section id="fonctionnement" class="bg-brand-800 py-20 lg:py-28">
      <div class="container-page">
        <div class="mx-auto max-w-2xl text-center">
          <span class="eyebrow text-accent-300">Fonctionnement</span>
          <h2 class="mt-3 text-3xl font-bold leading-tight text-white sm:text-4xl">
            Opérationnel en trois étapes
          </h2>
          <p class="mt-4 text-lg text-brand-100">
            De la création du compte à la mise à jour de votre fiche, comptez quelques minutes.
          </p>
        </div>

        <div class="mt-14 grid gap-8 md:grid-cols-3">
          <div class="rounded-2xl bg-white/5 p-7 ring-1 ring-white/10">
            <span class="flex h-10 w-10 items-center justify-center rounded-full bg-accent-500 text-sm font-bold text-white">1</span>
            <h3 class="mt-5 text-lg font-semibold text-white">Créez votre compte gérant</h3>
            <p class="mt-2 text-sm leading-relaxed text-brand-100">
              Inscrivez-vous depuis cette page avec votre numéro et un code PIN à six
              chiffres. Votre espace est prêt immédiatement.
            </p>
          </div>
          <div class="rounded-2xl bg-white/5 p-7 ring-1 ring-white/10">
            <span class="flex h-10 w-10 items-center justify-center rounded-full bg-accent-500 text-sm font-bold text-white">2</span>
            <h3 class="mt-5 text-lg font-semibold text-white">Complétez le profil</h3>
            <p class="mt-2 text-sm leading-relaxed text-brand-100">
              Photo, adresse, horaires et assurances acceptées : renseignez les informations
              que verront vos patients.
            </p>
          </div>
          <div class="rounded-2xl bg-white/5 p-7 ring-1 ring-white/10">
            <span class="flex h-10 w-10 items-center justify-center rounded-full bg-accent-500 text-sm font-bold text-white">3</span>
            <h3 class="mt-5 text-lg font-semibold text-white">Gardez votre fiche à jour</h3>
            <p class="mt-2 text-sm leading-relaxed text-brand-100">
              Activez le mode garde et ajustez vos horaires depuis votre espace, où que
              vous soyez, sur mobile comme sur ordinateur.
            </p>
          </div>
        </div>

        <p class="mx-auto mt-12 max-w-2xl text-center text-sm text-brand-100">
          Une question ? Consultez les
          <a href="#faq" class="font-semibold text-white underline decoration-accent-300 underline-offset-4 hover:text-accent-200">réponses aux questions fréquentes</a>.
        </p>
      </div>
    </section>

    <section id="faq" class="py-20 lg:py-28">
      <div class="container-page">
        <div class="mx-auto max-w-2xl text-center">
          <span class="eyebrow">Questions fréquentes</span>
          <h2 class="section-title mt-3">Vous vous demandez peut-être…</h2>
          <p class="mt-4 text-lg text-slate-600">
            Les réponses aux questions les plus courantes avant de créer votre espace.
          </p>
        </div>

        <div class="mx-auto mt-12 grid max-w-4xl gap-4 md:grid-cols-2">
          <details class="rounded-xl border border-slate-200 bg-white p-5 open:border-brand-200 open:shadow-card">
            <summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900">
              <span>La création d'un espace est-elle payante ?</span>
              <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-base font-bold text-brand-700">+</span>
            </summary>
            <p class="mt-3 text-sm leading-relaxed text-slate-600">
              Non. La création de votre espace gérant et la mise à jour de votre fiche
              pharmacie sont gratuites.
            </p>
          </details>

          <details class="rounded-xl border border-slate-200 bg-white p-5 open:border-brand-200 open:shadow-card">
            <summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900">
              <span>Comment indiquer que ma pharmacie est de garde ?</span>
              <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-base font-bold text-brand-700">+</span>
            </summary>
            <p class="mt-3 text-sm leading-relaxed text-slate-600">
              Depuis votre tableau de bord, activez le mode garde en un geste. Le statut
              apparaît alors en priorité pour les patients.
            </p>
          </details>

          <details class="rounded-xl border border-slate-200 bg-white p-5 open:border-brand-200 open:shadow-card">
            <summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900">
              <span>Mes assurances acceptées sont-elles visibles ?</span>
              <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-base font-bold text-brand-700">+</span>
            </summary>
            <p class="mt-3 text-sm leading-relaxed text-slate-600">
              Oui. Les assurances que vous cochez sont présentées sur votre fiche pour que
              vos patients sachent avant de se déplacer.
            </p>
          </details>

          <details class="rounded-xl border border-slate-200 bg-white p-5 open:border-brand-200 open:shadow-card">
            <summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900">
              <span>Ai-je besoin d'un ordinateur pour gérer ma fiche ?</span>
              <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-base font-bold text-brand-700">+</span>
            </summary>
            <p class="mt-3 text-sm leading-relaxed text-slate-600">
              Non. GoPharma fonctionne sur mobile comme sur ordinateur, directement dans
              votre navigateur, sans installation obligatoire.
            </p>
          </details>
        </div>
      </div>
    </section>

    <section class="pb-20 lg:pb-28">
      <div class="container-page">
        <div class="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-800 to-brand-600 px-8 py-14 text-center shadow-pop sm:px-16">
          <div class="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10"></div>
          <div class="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-accent-500/20"></div>
          <h2 class="relative text-3xl font-bold text-white sm:text-4xl">
            Prêt à faire connaître votre pharmacie ?
          </h2>
          <p class="relative mx-auto mt-4 max-w-xl text-brand-100">
            Créez votre espace gérant en quelques minutes et rendez votre officine
            facile à trouver pour vos patients.
          </p>
          <div class="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <a href="inscription" class="btn btn-lg bg-white text-brand-800 hover:bg-brand-50">
              Créer mon espace
            </a>
            <a href="connexion" class="btn btn-lg border border-white/40 text-white hover:bg-white/10">
              Se connecter
            </a>
          </div>
        </div>
      </div>
    </section>
    <section id="installation" class="pb-20 lg:pb-28">
      <div class="container-page">
        <div class="rounded-3xl border border-slate-200 bg-slate-50 px-6 py-10 sm:px-10">
          <p class="eyebrow">Application</p>
          <h2 class="mt-2 text-2xl font-bold text-slate-900">Installer l'application</h2>
          <p class="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Ajoutez GoPharma à l'écran d'accueil de votre téléphone : l'application s'ouvre en
            plein écran et les dernières données consultées restent disponibles hors ligne.
          </p>
          <div class="mt-5 flex flex-wrap items-center gap-3">
            <button id="install-btn" data-install type="button" class="btn-primary" hidden>Installer l'application</button>
            <p id="install-hint" class="text-xs text-slate-500">
              Sur iPhone : bouton Partager puis « Sur l'écran d'accueil ».
            </p>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="border-t border-slate-200 bg-slate-50">
    <div class="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
      <div class="lg:col-span-2">
        <img src="<?= asset_url('assets/img/logo.png') ?>" alt="GoPharma" class="h-12 w-auto" />
        <p class="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
          GoPharma accompagne les gérants de pharmacie et les patients en Côte d'Ivoire :
          localisation, garde et assurances réunis dans une seule plateforme.
        </p>
        <p class="mt-3 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          Installable sur mobile et ordinateur
        </p>
      </div>
      <div>
        <h4 class="text-sm font-semibold text-slate-900">Navigation</h4>
        <ul class="mt-4 space-y-2.5 text-sm text-slate-600">
          <li><a href="#pour-vous" class="hover:text-brand-700">Pour vous</a></li>
          <li><a href="#fonctionnalites" class="hover:text-brand-700">Fonctionnalités</a></li>
          <li><a href="#fonctionnement" class="hover:text-brand-700">Fonctionnement</a></li>
          <li><a href="#faq" class="hover:text-brand-700">Questions</a></li>
          <li><a href="pharmacies" class="hover:text-brand-700">Pharmacies</a></li>
        </ul>
      </div>
      <div>
        <h4 class="text-sm font-semibold text-slate-900">Espace gérant</h4>
        <ul class="mt-4 space-y-2.5 text-sm text-slate-600">
          <li><a href="inscription" class="hover:text-brand-700">Créer un compte</a></li>
          <li><a href="connexion" class="hover:text-brand-700">Connexion</a></li>
          <li><a href="dashboard" class="hover:text-brand-700">Tableau de bord</a></li>
        </ul>
      </div>
    </div>
    <div class="border-t border-slate-200">
      <div class="container-page flex flex-col items-center justify-between gap-3 py-6 text-sm text-slate-500 sm:flex-row">
        <p>&copy; <span id="year"></span> GoPharma. Tous droits réservés.</p>
        <p>La pharmacie idéale partout</p>
      </div>
    </div>
  </footer>

  <script src="<?= asset_url('assets/js/landing.js') ?>"></script>
  <script src="<?= asset_url('assets/js/pwa.js') ?>"></script>
  <script src="<?= asset_url('assets/js/share.js') ?>"></script>
</body>
</html>
