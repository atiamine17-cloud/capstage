/**
 * CapStage — Logique front-end (Vanilla JS, sans framework)
 * Fonctionnalités :
 *  1. Chargement dynamique des offres depuis offres.json
 *  2. Internationalisation complète FR / EN (interface statique + cartes dynamiques + localStorage)
 *  3. Filtre Région / Continent (boutons rapides rétro + menu déroulant synchronisé)
 *  4. Synchronisation automatique des listes déroulantes (Régions / Pays / Domaines)
 *  5. Filtrage temps réel bilingue (mot-clé sans accent FR/EN, région, pays, domaine, durée, convention FR)
 *  6. Cas "0 résultat" intelligent avec pré-remplissage du formulaire Formspree
 *  7. Tracking des clics sortants vers les offres (console + Google Analytics + Clarity)
 *  8. Modale accessible & envoi fluide des formulaires Formspree
 */

document.addEventListener("DOMContentLoaded", () => {
  // --- Références DOM ---
  const heroWindow = document.getElementById("heroWindow");
  const heroTitlebar = document.getElementById("heroTitlebar");
  const minimizeHeroBtn = document.getElementById("minimizeHeroBtn");
  const expandHeroBtn = document.getElementById("expandHeroBtn");
  const closeHeroBtn = document.getElementById("closeHeroBtn");

  const searchSection = document.querySelector(".search-section");
  const searchInput = document.getElementById("searchInput");
  const mobileFiltersToggleBtn = document.getElementById("mobileFiltersToggleBtn");
  const mobileCollapsibleFilters = document.getElementById("mobileCollapsibleFilters");
  const mobileApplyFiltersBtn = document.getElementById("mobileApplyFiltersBtn");
  const scrollTopBtn = document.getElementById("scrollTopBtn");
  const regionChips = document.querySelectorAll(".region-chip[data-region]");
  const suggestionChips = document.querySelectorAll(".suggestion-chip");
  const regionChipEurope = document.getElementById("regionChipEurope");
  const countrySelect = document.getElementById("countrySelect");
  const domainSelect = document.getElementById("domainSelect");
  const durationSelect = document.getElementById("durationSelect");
  const conventionCheckbox = document.getElementById("conventionCheckbox");
  const conventionLabelText = document.getElementById("conventionLabelText");
  const toggleAdvancedFiltersBtn = document.getElementById("toggleAdvancedFiltersBtn");
  const advancedFiltersPanel = document.getElementById("advancedFiltersPanel");
  const salarySelect = document.getElementById("salarySelect");
  const levelSelect = document.getElementById("levelSelect");
  const languageSelect = document.getElementById("languageSelect");

  const resultsCount = document.getElementById("resultsCount");
  const offersHeaderCount = document.getElementById("offersHeaderCount");
  const filtersFooter = document.getElementById("filtersFooter");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const emptyResetBtn = document.getElementById("emptyResetBtn");

  const offersSection = document.getElementById("offres-db");
  const offersWindow = offersSection ? offersSection.querySelector(".offers-window") : null;
  const activeFiltersBar = document.getElementById("activeFiltersBar");
  const durationFilterNotice = document.getElementById("durationFilterNotice");
  const filterLoadingState = document.getElementById("filterLoadingState");
  const offersGrid = document.getElementById("offersGrid");
  const paginationBar = document.getElementById("paginationBar");
  const emptyState = document.getElementById("emptyState");

  // Champs du formulaire "0 résultat" (pré-remplis selon la recherche active)
  const emptyCountryInput = document.getElementById("emptyCountry");
  const emptyDomainSelect = document.getElementById("emptyDomain");
  const emptySearchQueryInput = document.getElementById("emptySearchQueryInput");

  // Modale & Langue
  const langToggleBtn = document.getElementById("langToggleBtn");
  const alertModal = document.getElementById("alertModal");
  const openModalBtn = document.getElementById("openModalBtn");
  const footerOpenModalBtn = document.getElementById("footerOpenModalBtn");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const modalEmailInput = document.getElementById("modalEmail");
  const modalCountryInput = document.getElementById("modalCountry");
  const modalDomainSelect = document.getElementById("modalDomain");

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function getScrollBehavior() {
    return prefersReducedMotion() ? "auto" : "smooth";
  }

  // Paramètres pagination adaptative & micro-chargement
  function getOffersPerPage() {
    const w = window.innerWidth;
    if (w < 768) return 10;
    if (w < 1024) return 12;
    if (w < 1200) return 18;
    if (w < 1380) return 12;
    return 18;
  }
  const SEARCH_DEBOUNCE_MS = 120;
  const FEEDBACK_FLASH_MS = 240;

  // Stockage en mémoire
  let allOffers = [];
  let selectedRegion = "";
  let currentFilteredOffers = [];
  let currentPage = 1;
  let includeUnspecifiedDuration = false;
  let exactDurationMatchCount = 0;
  let unspecifiedDurationPoolCount = 0;
  let autoFallbackUnspecifiedDuration = false;
  let isRestoringState = false;
  let searchDebounceTimer = null;
  let feedbackFlashTimer = null;
  let isLoaded = false;
  let loadFailed = false;
  let lastFocusedElement = null;

  // =========================================================================
  // 1. DICTIONNAIRE I18N (FR / EN) & TABLES GÉOGRAPHIQUES / MÉTIERS
  // =========================================================================

  const STORAGE_LANG_KEY = "capstage_lang";
  const STORAGE_HERO_COLLAPSED_KEY = "capstage_hero_collapsed";
  const STORAGE_OFFERS_STATE_KEY = "capstage_offers_state";

  const translations = {
    fr: {
      pageTitle: "CapStage.OS — Tous les stages à l'étranger au même endroit",
      skipToContent: "Aller au contenu principal",
      navBrandAria: "CapStage - Accueil",
      navMainAria: "Navigation principale",
      navOffers: "[OFFRES]",
      navCvGuides: "[📄 GUIDES CV]",
      navCvGuidesShort: "[📄 CV]",
      navReadme: "[À PROPOS]",
      navAlerts: "[ALERTES EMAIL]",
      navAlertsShort: "[🔔 ALERTES]",
      langToggleAria: "Passer le site en anglais (Switch to English)",

      heroWinTitle: "🌐 welcome_capstage.exe",
      heroCollapsedHint: "[cliquer pour rouvrir]",
      heroCollapseBtn: "[− Réduire]",
      heroExpandBtn: "[+ Rouvrir]",
      heroMinimizeAria: "Réduire la fenêtre d'accueil",
      heroExpandAria: "Agrandir la fenêtre d'accueil",
      heroCloseAria: "Fermer la fenêtre d'accueil",
      heroBadge: "PROJET ÉTUDIANT • 100 % GRATUIT",
      heroTitle: "Tous les stages à l'étranger au même endroit.",
      heroSubtitle:
        "Sans passer par des agences payantes. Offres vérifiées et adaptées aux étudiants français.",
      heroPill1: "[✓] Candidature directe entreprise",
      heroPill2: "[✓] Zéro frais cachés",
      heroPill3: "[✓] Filtre convention française",
      heroCvCta: "[📄 Modèles de CV par pays (.docx) →]",

      searchSectionAria: "Recherche et filtres d'offres",
      searchWinTitle: "🔍 search_internships.exe",
      regionShortcutsAria: "Filtrer par continent",
      regionQuickLabel: "CONTINENT :",
      regionChipAll: "[Toutes]",
      regionChipAsia: "[🌏 Asie]",
      regionChipAfrica: "[🌍 Afrique]",
      regionChipEurope: "Europe",
      regionChipNA: "[🌎 Amérique du Nord]",
      regionChipME: "[🕌 Moyen-Orient]",
      regionChipLatAm: "[🌎 Amérique Latine]",
      regionChipOceania: "[🌏 Océanie]",

      searchSuggestionsAria: "Exemples de recherche",
      searchSuggestionsLabel: "EXEMPLES :",
      suggestIR: "[Relations Internationales]",
      suggestSC: "[Supply Chain]",
      suggestMarketing: "[Marketing]",
      suggestIT: "[Informatique]",
      suggestFinance: "[Finance]",
      suggestFashion: "[Mode & Luxe]",

      filterSearchLabel: "Recherche mot-clé",
      filterSearchPlaceholder: "Poste, entreprise, ville (ex. Tokyo, Casablanca...)",
      filterCountryLabel: "Pays cible",
      filterCountryAll: "Tous les pays",
      filterDomainLabel: "Domaine",
      filterDomainAll: "Tous les domaines",
      filterDurationLabel: "Durée",
      filterDurationAll: "Toutes les durées",
      filterDurationShort: "2–3 mois",
      filterDurationLong: "4–6 mois",
      filterConventionLabel: "Convention de stage française acceptée uniquement",
      advancedFiltersTitle: "Filtres avancés",
      filterSalaryLabel: "Rémunération",
      filterSalaryAll: "Toutes les offres",
      filterSalarySpecified: "Rémunération précisée uniquement",
      filterSalaryExcludeUnpaid: "Exclure les stages non rémunérés",
      filterSalaryUnspecified: "Non précisée",
      filterLevelLabel: "Niveau d'étude",
      filterLevelAll: "Tous les niveaux",
      filterLevelBachelor: "Bachelor / Licence / Undergrad",
      filterLevelMaster: "Master / MBA / Fin d'études (PFE)",
      filterLevelPhd: "PhD / Doctorat",
      filterLevelUnspecified: "Non précisé",
      filterLanguageLabel: "Langue mentionnée",
      filterLanguageAll: "Toutes les langues",
      filterLangFr: "Français",
      filterLangEn: "Anglais",
      filterLangDe: "Allemand",
      filterLangEs: "Espagnol",
      filterLangIt: "Italien",
      filterLangNl: "Néerlandais",
      filterLangJa: "Japonais",
      filterLanguageUnspecified: "Non précisée",
      resultsLoading: "Chargement des offres...",
      resultsError: "Erreur de chargement",
      resetFilters: "[Réinitialiser]",
      mobileFiltersLabel: "Filtres",
      mobileFiltersHide: "Masquer les filtres",
      mobileShowOffersBtn: "[Afficher les {count} offres ↓]",
      scrollTopBtn: "[↑ Filtres]",
      scrollTopAria: "Revenir aux filtres",

      activeFiltersLabel: "FILTRES ACTIFS :",
      activeFilterRemoveAria: "Retirer le filtre",
      activeFilterSearch: "Mot-clé",
      activeFilterRegion: "Continent",
      activeFilterCountry: "Pays",
      activeFilterDomain: "Domaine",
      activeFilterDuration: "Durée",
      activeFilterConvention: "Convention FR",
      activeFilterSalary: "Rémunération",
      activeFilterLevel: "Niveau",
      activeFilterLanguage: "Langue",

      offersSectionAria: "Résultats des offres de stage",
      offersHeading: "Liste des offres de stage",
      offersWinTitle: "📂 offres_stages.db",
      filterUpdating: "Actualisation de offres_stages.db...",
      paginationAria: "Pagination des offres",
      paginationPrev: "[ < Précédent ]",
      paginationNext: "[ Suivant > ]",
      paginationStatus: "Affichage {start}–{end} sur {total} • Page {page} / {pages}",

      badgeConvention: "✓ Convention FR OK",
      badgeVisa: "🛂 Visa facilité",
      badgeRemote: "💻 Télétravail partiel",
      badgeDurationUnspecified: "⏳ Durée non précisée",
      badgeLangKorean: "🌐 Annonce en coréen",
      badgeLangJapanese: "🌐 Annonce en japonais",
      badgeLangChinese: "🌐 Annonce en chinois",
      durationNoticeStrict: "🗓️ {exact} offre(s) confirmée(s) « {duration} » affichée(s).",
      durationNoticeExpanded:
        "🗓️ {exact} offre(s) confirmée(s) « {duration} » en tête + {unspec} à durée non précisée.",
      durationNoticeAutoFallback:
        "🗓️ Aucune offre n'indique explicitement « {duration} » ici — affichage des {unspec} offres à durée non précisée (à vérifier sur l'annonce).",
      durationShowUnspecifiedBtn: "[+ Inclure {unspec} durées non précisées]",
      durationHideUnspecifiedBtn: "[− Masquer les durées non précisées]",
      durationGridDivider:
        "⏳ Offres suivantes : durée non précisée dans l'intitulé (à vérifier sur le portail de l'entreprise)",
      salaryTooltip: "Gratification indicative",
      cardCta: "Voir l'offre →",

      emptyTitle: "0_RESULTAT_TROUVE.LOG",
      emptyText:
        "Pas encore d'offre pour cette recherche précise — laisse ton e-mail et ton pays cible, je t'envoie les prochaines dès qu'elles tombent.",
      emptyEmailLabel: "Ton e-mail étudiant ou perso *",
      emptyEmailPlaceholder: "prenom.nom@ecole.fr",
      emptyCountryLabel: "Pays souhaité *",
      emptyCountryPlaceholder: "Ex. Japon, Maroc, Singapour...",
      emptyDomainLabel: "Domaine recherché *",
      formDomainPlaceholder: "Choisir un domaine",
      formDomainOther: "Autre",
      emptySubmitBtn: "M'alerter dès qu'une offre tombe →",
      emptyResetBtn: "Voir toutes les offres disponibles",

      readmeWinTitle: "📄 readme_capstage.txt",
      readmeHeading: "À propos de CapStage.OS",
      why1Title: "Un radar mondial, mis à jour chaque matin",
      why1Text:
        "Plus besoin d'éplucher des dizaines de jobboards locaux pays par pays : chaque matin, les nouvelles offres de stage en Europe, Amérique du Nord, Asie, Afrique et Océanie sont centralisées au même endroit.",
      why2Title: "Directement chez l'entreprise, sans intermédiaire",
      why2Text:
        "Chaque lien te renvoie vers le portail carrière officiel de l'entreprise. Pas d'agence de placement payante ni de frais cachés : tu postules directement à la source.",
      why3Title: "Pensé pour les étudiants et les conventions FR",
      why3Text:
        "Filtre en quelques secondes par pays, durée, niveau ou langue, et repère rapidement les offres compatibles avec une convention de stage française ou des démarches visa simplifiées (VIE, J-1, EIC...).",

      newsWinTitle: "📧 new_offers_alert.msg",
      newsTag: "ALERTE STAGES GRATUITE",
      newsTitle: "Reçois chaque semaine les nouvelles offres dans ta boîte mail",
      newsDesc:
        "Indique le pays et le domaine que tu vises. Dès que de nouvelles offres vérifiées sortent, tu les reçois avant qu'elles ne soient saturées sur LinkedIn.",
      newsPerk1: "[✓] 100 % gratuit, créé par un étudiant pour les étudiants",
      newsPerk2: "[✓] Désinscription en 1 clic dès que tu as signé ton stage",
      sectionEmailLabel: "Ton adresse e-mail *",
      sectionEmailPlaceholder: "camille.martin@etudiant.fr",
      sectionCountryLabel: "Pays souhaité *",
      sectionCountryPlaceholder: "Ex. Japon, Vietnam, Maroc, Canada...",
      sectionDomainLabel: "Domaine *",
      sectionDomainPlaceholder: "Sélectionner ton domaine",
      newsSubmitBtn: "Exécuter l'alerte personnalisée →",
      newsDisclaimer: "Aucun spam. Tes données ne sont jamais revendues.",

      footerDesc: "— Agrégateur indépendant de stages à l'étranger pour étudiants français.",
      footerStatus: "STATUT : 100 % GRATUIT",
      footerAlertBtn: "[CRÉER UNE ALERTE]",

      modalWinTitle: "📧 subscribe_alert.exe",
      modalCloseAria: "Fermer la fenêtre",
      modalTag: "ALERTE PERSONNALISÉE",
      modalTitle: "Recevoir les nouvelles offres",
      modalDesc:
        "Dis-moi ce que tu cherches : je t'envoie gratuitement les meilleures offres vérifiées dès qu'elles sont publiées.",
      modalEmailLabel: "Ton adresse e-mail *",
      modalEmailPlaceholder: "prenom.nom@ecole.fr",
      modalCountryLabel: "Pays souhaité *",
      modalCountryPlaceholder: "Ex. Thaïlande, Sénégal, États-Unis...",
      modalDomainLabel: "Domaine *",
      modalSubmitBtn: "Activer mon alerte gratuite →",
      modalDisclaimer: "Zéro spam • Désinscription libre à tout moment.",

      formSending: "Envoi en cours...",
      formSuccessDemo:
        "✓ Test réussi ! Remplace « TON_ID_FORMSPREE » dans index.html par ton vrai ID Formspree pour recevoir les inscrits par mail.",
      formSuccessProd:
        "🎉 C'est noté ! Tu recevras les prochaines offres correspondant à ta recherche dès leur sortie.",
      formErrorValidation:
        "⚠️ Vérifie ton adresse e-mail et les champs obligatoires, puis réessaie.",
      formErrorRateLimit:
        "⚠️ Trop de tentatives rapprochées. Patiente quelques secondes puis clique à nouveau.",
      formErrorNetwork:
        "⚠️ Impossible de contacter le serveur (connexion ou bloqueur). Tes champs sont conservés : réessaie dans un instant.",
      fileProtocolTitle: "Chargement local bloqué par le navigateur",
      fileProtocolHtml:
        "Si tu as ouvert <code>index.html</code> en double-cliquant dessus (<code>file://</code>), le navigateur bloque la lecture de <code>offres.json</code> par sécurité. Lance un petit serveur local (ex. extension <strong>Live Server</strong> sur VS Code ou <code>python -m http.server</code>) : sur <strong>GitHub Pages</strong>, tout fonctionnera automatiquement !",
    },

    en: {
      pageTitle: "CapStage.OS — All International Internships in One Place",
      skipToContent: "Skip to main content",
      navBrandAria: "CapStage - Home",
      navMainAria: "Main navigation",
      navOffers: "[OFFERS]",
      navCvGuides: "[📄 CV GUIDES]",
      navCvGuidesShort: "[📄 CV]",
      navReadme: "[ABOUT]",
      navAlerts: "[EMAIL ALERTS]",
      navAlertsShort: "[🔔 ALERTS]",
      langToggleAria: "Switch language to French (Passer en français)",

      heroWinTitle: "🌐 welcome_capstage.exe",
      heroCollapsedHint: "[click to reopen]",
      heroCollapseBtn: "[− Minimize]",
      heroExpandBtn: "[+ Expand]",
      heroMinimizeAria: "Minimize welcome window",
      heroExpandAria: "Expand welcome window",
      heroCloseAria: "Close welcome window",
      heroBadge: "STUDENT PROJECT • 100% FREE",
      heroTitle: "All international internships in one place.",
      heroSubtitle:
        "Skip paid placement agencies. Verified internships tailored for students from France.",
      heroPill1: "[✓] Apply directly to companies",
      heroPill2: "[✓] Zero agency fees",
      heroPill3: "[✓] French internship agreement filter",
      heroCvCta: "[📄 Country CV templates (.docx) →]",

      searchSectionAria: "Search and filter internships",
      searchWinTitle: "🔍 search_internships.exe",
      regionShortcutsAria: "Filter by continent",
      regionQuickLabel: "CONTINENT:",
      regionChipAll: "[All]",
      regionChipAsia: "[🌏 Asia]",
      regionChipAfrica: "[🌍 Africa]",
      regionChipEurope: "Europe",
      regionChipNA: "[🌎 North America]",
      regionChipME: "[🕌 Middle East]",
      regionChipLatAm: "[🌎 Latin America]",
      regionChipOceania: "[🌏 Oceania]",

      searchSuggestionsAria: "Search examples",
      searchSuggestionsLabel: "TRY:",
      suggestIR: "[International Relations]",
      suggestSC: "[Supply Chain]",
      suggestMarketing: "[Marketing]",
      suggestIT: "[Software / IT]",
      suggestFinance: "[Finance]",
      suggestFashion: "[Fashion & Luxury]",

      filterSearchLabel: "Keyword search",
      filterSearchPlaceholder: "Role, company, city (e.g. Tokyo, Casablanca...)",
      filterCountryLabel: "Target country",
      filterCountryAll: "All countries",
      filterDomainLabel: "Field",
      filterDomainAll: "All fields",
      filterDurationLabel: "Duration",
      filterDurationAll: "All durations",
      filterDurationShort: "2–3 months",
      filterDurationLong: "4–6 months",
      filterConventionLabel: "French internship agreement accepted only",
      advancedFiltersTitle: "Advanced filters",
      filterSalaryLabel: "Compensation",
      filterSalaryAll: "All offers",
      filterSalarySpecified: "Specified compensation only",
      filterSalaryExcludeUnpaid: "Exclude unpaid internships",
      filterSalaryUnspecified: "Not specified",
      filterLevelLabel: "Study level",
      filterLevelAll: "All levels",
      filterLevelBachelor: "Bachelor / Undergrad",
      filterLevelMaster: "Master / MBA / Graduate",
      filterLevelPhd: "PhD / Doctorate",
      filterLevelUnspecified: "Not specified",
      filterLanguageLabel: "Mentioned language",
      filterLanguageAll: "All languages",
      filterLangFr: "French",
      filterLangEn: "English",
      filterLangDe: "German",
      filterLangEs: "Spanish",
      filterLangIt: "Italian",
      filterLangNl: "Dutch",
      filterLangJa: "Japanese",
      filterLanguageUnspecified: "Not specified",
      resultsLoading: "Loading offers...",
      resultsError: "Loading error",
      resetFilters: "[Reset filters]",
      mobileFiltersLabel: "Filters",
      mobileFiltersHide: "Hide filters",
      mobileShowOffersBtn: "[Show {count} offers ↓]",
      scrollTopBtn: "[↑ Filters]",
      scrollTopAria: "Back to filters",

      activeFiltersLabel: "ACTIVE FILTERS:",
      activeFilterRemoveAria: "Remove filter",
      activeFilterSearch: "Keyword",
      activeFilterRegion: "Continent",
      activeFilterCountry: "Country",
      activeFilterDomain: "Field",
      activeFilterDuration: "Duration",
      activeFilterConvention: "French Agreement",
      activeFilterSalary: "Compensation",
      activeFilterLevel: "Level",
      activeFilterLanguage: "Language",

      offersSectionAria: "Internship search results",
      offersHeading: "Internship listings",
      offersWinTitle: "📂 internship_offers.db",
      filterUpdating: "Updating internship_offers.db...",
      paginationAria: "Offers pagination",
      paginationPrev: "[ < Prev ]",
      paginationNext: "[ Next > ]",
      paginationStatus: "Showing {start}–{end} of {total} • Page {page} / {pages}",

      badgeConvention: "✓ French Agreement OK",
      badgeVisa: "🛂 Visa Support",
      badgeRemote: "💻 Hybrid / Remote",
      badgeDurationUnspecified: "⏳ Duration not specified",
      badgeLangKorean: "🌐 Korean posting",
      badgeLangJapanese: "🌐 Japanese posting",
      badgeLangChinese: "🌐 Chinese posting",
      durationNoticeStrict: "🗓️ Showing {exact} confirmed “{duration}” internship(s).",
      durationNoticeExpanded:
        "🗓️ {exact} confirmed “{duration}” internship(s) first + {unspec} with unspecified duration.",
      durationNoticeAutoFallback:
        "🗓️ No role explicitly states “{duration}” here — showing {unspec} unspecified-duration roles (verify on the posting).",
      durationShowUnspecifiedBtn: "[+ Include {unspec} unspecified durations]",
      durationHideUnspecifiedBtn: "[− Hide unspecified durations]",
      durationGridDivider:
        "⏳ Below: duration not specified in title (verify on company portal)",
      salaryTooltip: "Estimated compensation",
      cardCta: "View offer →",

      emptyTitle: "0_RESULTS_FOUND.LOG",
      emptyText:
        "No matching internship for this exact search yet — drop your email and target country, and I'll send you the next ones as soon as they land.",
      emptyEmailLabel: "Your student or personal email *",
      emptyEmailPlaceholder: "alex.martin@university.edu",
      emptyCountryLabel: "Target country *",
      emptyCountryPlaceholder: "E.g. Japan, Morocco, Singapore...",
      emptyDomainLabel: "Target field *",
      formDomainPlaceholder: "Choose a field",
      formDomainOther: "Other",
      emptySubmitBtn: "Notify me when an offer drops →",
      emptyResetBtn: "View all available internships",

      readmeWinTitle: "📄 readme_capstage.txt",
      readmeHeading: "About CapStage.OS",
      why1Title: "One global radar, updated every morning",
      why1Text:
        "No more digging through dozens of local job boards country by country: every morning, new internship openings across Europe, North America, Asia, Africa and Oceania are centralized in one place.",
      why2Title: "Direct to companies, zero middlemen",
      why2Text:
        "Every listing takes you straight to the company's official career portal. No paid placement agencies, no hidden fees: you apply directly at the source.",
      why3Title: "Built for international students",
      why3Text:
        "Filter in seconds by country, duration, study level or language, and quickly spot roles compatible with French internship agreements or streamlined visa paths (VIE, J-1, IEC...).",

      newsWinTitle: "📧 new_offers_alert.msg",
      newsTag: "FREE INTERNSHIP ALERTS",
      newsTitle: "Get new verified internships in your inbox every week",
      newsDesc:
        "Tell me your target country and field. Whenever new verified roles go live, you'll get them before they get flooded on LinkedIn.",
      newsPerk1: "[✓] 100% free, built by a student for students",
      newsPerk2: "[✓] One-click unsubscribe once you've signed your offer",
      sectionEmailLabel: "Your email address *",
      sectionEmailPlaceholder: "camille.martin@university.edu",
      sectionCountryLabel: "Target country *",
      sectionCountryPlaceholder: "E.g. Japan, Vietnam, Morocco, Canada...",
      sectionDomainLabel: "Field *",
      sectionDomainPlaceholder: "Select your field",
      newsSubmitBtn: "Activate my custom alert →",
      newsDisclaimer: "Zero spam. Your data is never sold or shared.",

      footerDesc: "— Independent international internship aggregator for students.",
      footerStatus: "STATUS: 100% FREE",
      footerAlertBtn: "[SET EMAIL ALERT]",

      modalWinTitle: "📧 subscribe_alert.exe",
      modalCloseAria: "Close window",
      modalTag: "CUSTOM EMAIL ALERT",
      modalTitle: "Get new internship alerts",
      modalDesc:
        "Tell me what you're looking for: I'll send you the best verified internships for free as soon as they're posted.",
      modalEmailLabel: "Your email address *",
      modalEmailPlaceholder: "alex.martin@university.edu",
      modalCountryLabel: "Target country *",
      modalCountryPlaceholder: "E.g. Thailand, Senegal, United States...",
      modalDomainLabel: "Field *",
      modalSubmitBtn: "Enable my free alert →",
      modalDisclaimer: "Zero spam • Unsubscribe anytime in one click.",

      formSending: "Sending...",
      formSuccessDemo:
        "✓ Test successful! Replace “TON_ID_FORMSPREE” in index.html with your real Formspree ID to receive sign-ups by email.",
      formSuccessProd:
        "🎉 You're on the list! You'll receive the next matching internship offers as soon as they drop.",
      formErrorValidation:
        "⚠️ Please check your email address and required fields, then try again.",
      formErrorRateLimit:
        "⚠️ Too many attempts. Wait a few seconds and click again.",
      formErrorNetwork:
        "⚠️ Could not reach the server (network or blocker). Your inputs are saved — try again shortly.",
      fileProtocolTitle: "Local file loading blocked by browser",
      fileProtocolHtml:
        "If you opened <code>index.html</code> directly via double-click (<code>file://</code>), browsers block reading <code>offres.json</code> for security reasons. Start a local server (e.g. VS Code <strong>Live Server</strong> or <code>python -m http.server</code>) — on <strong>GitHub Pages</strong>, everything works automatically!",
    },
  };

  // Régions : traduction EN + icônes
  const REGION_EN_MAP = {
    Asie: "Asia",
    Afrique: "Africa",
    Europe: "Europe",
    "Amérique du Nord": "North America",
    "Moyen-Orient": "Middle East",
    "Amérique Latine": "Latin America",
    Océanie: "Oceania",
  };

  // Correspondance Pays (clé technique FR -> affichage EN)
  const COUNTRY_EN_MAP = {
    // Asie
    Chine: "China",
    Japon: "Japan",
    "Corée du Sud": "South Korea",
    Vietnam: "Vietnam",
    Thaïlande: "Thailand",
    Singapour: "Singapore",
    Taïwan: "Taiwan",
    "Hong Kong": "Hong Kong",
    Indonésie: "Indonesia",
    Malaisie: "Malaysia",
    Philippines: "Philippines",
    Inde: "India",
    Cambodge: "Cambodia",
    "Sri Lanka": "Sri Lanka",
    // Moyen-Orient
    "Émirats arabes unis": "United Arab Emirates",
    "Arabie saoudite": "Saudi Arabia",
    Qatar: "Qatar",
    // Afrique
    Maroc: "Morocco",
    "Afrique du Sud": "South Africa",
    Sénégal: "Senegal",
    "Côte d'Ivoire": "Ivory Coast",
    Kenya: "Kenya",
    Nigeria: "Nigeria",
    Égypte: "Egypt",
    Tunisie: "Tunisia",
    Ghana: "Ghana",
    Rwanda: "Rwanda",
    Maurice: "Mauritius",
    Ouganda: "Uganda",
    Tanzanie: "Tanzania",
    Cameroun: "Cameroon",
    Algérie: "Algeria",
    Bénin: "Benin",
    Togo: "Togo",
    Mali: "Mali",
    "Burkina Faso": "Burkina Faso",
    Éthiopie: "Ethiopia",
    Zambie: "Zambia",
    "RD Congo": "DR Congo",
    Botswana: "Botswana",
    Namibie: "Namibia",
    Mozambique: "Mozambique",
    Angola: "Angola",
    Zimbabwe: "Zimbabwe",
    // Europe
    "Royaume-Uni": "United Kingdom",
    Espagne: "Spain",
    Allemagne: "Germany",
    "Pays-Bas": "Netherlands",
    Irlande: "Ireland",
    Suisse: "Switzerland",
    Belgique: "Belgium",
    Italie: "Italy",
    Portugal: "Portugal",
    Suède: "Sweden",
    Danemark: "Denmark",
    Pologne: "Poland",
    Luxembourg: "Luxembourg",
    Autriche: "Austria",
    Finlande: "Finland",
    Norvège: "Norway",
    "République tchèque": "Czechia",
    Roumanie: "Romania",
    Hongrie: "Hungary",
    Grèce: "Greece",
    Bulgarie: "Bulgaria",
    // Amériques & Océanie
    "États-Unis": "United States",
    Canada: "Canada",
    Mexique: "Mexico",
    Brésil: "Brazil",
    Argentine: "Argentina",
    Colombie: "Colombia",
    Chili: "Chile",
    Australie: "Australia",
    "Nouvelle-Zélande": "New Zealand",
  };

  // Région par défaut associée aux pays (enrichie automatiquement depuis offres.json)
  const COUNTRY_REGIONS = {
    Chine: "Asie",
    Japon: "Asie",
    "Corée du Sud": "Asie",
    Vietnam: "Asie",
    Thaïlande: "Asie",
    Singapour: "Asie",
    Taïwan: "Asie",
    "Hong Kong": "Asie",
    Indonésie: "Asie",
    Malaisie: "Asie",
    Philippines: "Asie",
    Inde: "Asie",
    Cambodge: "Asie",
    "Sri Lanka": "Asie",
    "Émirats arabes unis": "Moyen-Orient",
    "Arabie saoudite": "Moyen-Orient",
    Qatar: "Moyen-Orient",
    Maroc: "Afrique",
    "Afrique du Sud": "Afrique",
    Sénégal: "Afrique",
    "Côte d'Ivoire": "Afrique",
    Kenya: "Afrique",
    Nigeria: "Afrique",
    Égypte: "Afrique",
    Tunisie: "Afrique",
    Ghana: "Afrique",
    Rwanda: "Afrique",
    Maurice: "Afrique",
    Ouganda: "Afrique",
    Tanzanie: "Afrique",
    Cameroun: "Afrique",
    Algérie: "Afrique",
    Bénin: "Afrique",
    Togo: "Afrique",
    Mali: "Afrique",
    "Burkina Faso": "Afrique",
    Éthiopie: "Afrique",
    Zambie: "Afrique",
    "RD Congo": "Afrique",
    Botswana: "Afrique",
    Namibie: "Afrique",
    Mozambique: "Afrique",
    Angola: "Afrique",
    Zimbabwe: "Afrique",
    "Royaume-Uni": "Europe",
    Espagne: "Europe",
    Allemagne: "Europe",
    "Pays-Bas": "Europe",
    Irlande: "Europe",
    Suisse: "Europe",
    Belgique: "Europe",
    Italie: "Europe",
    Portugal: "Europe",
    Suède: "Europe",
    Danemark: "Europe",
    Pologne: "Europe",
    Luxembourg: "Europe",
    Autriche: "Europe",
    Finlande: "Europe",
    Norvège: "Europe",
    "République tchèque": "Europe",
    Roumanie: "Europe",
    Hongrie: "Europe",
    Grèce: "Europe",
    Bulgarie: "Europe",
    "États-Unis": "Amérique du Nord",
    Canada: "Amérique du Nord",
    Mexique: "Amérique Latine",
    Brésil: "Amérique Latine",
    Argentine: "Amérique Latine",
    Colombie: "Amérique Latine",
    Chili: "Amérique Latine",
    Australie: "Océanie",
    "Nouvelle-Zélande": "Océanie",
  };

  // Codes ISO 3166-1 alpha-2 associés aux pays (pour les drapeaux SVG flag-icons)
  const COUNTRY_ISO_MAP = {
    Chine: "cn",
    Japon: "jp",
    "Corée du Sud": "kr",
    Vietnam: "vn",
    Thaïlande: "th",
    Singapour: "sg",
    Taïwan: "tw",
    "Hong Kong": "hk",
    Indonésie: "id",
    Malaisie: "my",
    Philippines: "ph",
    Inde: "in",
    Cambodge: "kh",
    "Sri Lanka": "lk",
    "Émirats arabes unis": "ae",
    "Arabie saoudite": "sa",
    Qatar: "qa",
    Maroc: "ma",
    "Afrique du Sud": "za",
    Sénégal: "sn",
    "Côte d'Ivoire": "ci",
    Kenya: "ke",
    Nigeria: "ng",
    Égypte: "eg",
    Tunisie: "tn",
    Ghana: "gh",
    Rwanda: "rw",
    Maurice: "mu",
    Ouganda: "ug",
    Tanzanie: "tz",
    Cameroun: "cm",
    Algérie: "dz",
    Bénin: "bj",
    Togo: "tg",
    Mali: "ml",
    "Burkina Faso": "bf",
    Éthiopie: "et",
    Zambie: "zm",
    "RD Congo": "cd",
    Botswana: "bw",
    Namibie: "na",
    Mozambique: "mz",
    Angola: "ao",
    Zimbabwe: "zw",
    France: "fr",
    "Royaume-Uni": "gb",
    Espagne: "es",
    Allemagne: "de",
    "Pays-Bas": "nl",
    Irlande: "ie",
    Suisse: "ch",
    Belgique: "be",
    Italie: "it",
    Portugal: "pt",
    Suède: "se",
    Danemark: "dk",
    Pologne: "pl",
    Luxembourg: "lu",
    Autriche: "at",
    Finlande: "fi",
    Norvège: "no",
    "République tchèque": "cz",
    Roumanie: "ro",
    Hongrie: "hu",
    Grèce: "gr",
    Bulgarie: "bg",
    "États-Unis": "us",
    Canada: "ca",
    Mexique: "mx",
    Brésil: "br",
    Argentine: "ar",
    Colombie: "co",
    Chili: "cl",
    Australie: "au",
    "Nouvelle-Zélande": "nz",
  };

  /**
   * Convertit un emoji drapeau régional (ex. "🇵🇪") en code ISO-2 ("pe") en secours
   */
  function emojiFlagToIsoCode(emoji) {
    const chars = Array.from(String(emoji || "").trim());
    if (chars.length !== 2) return "";
    const codes = chars.map((ch) => ch.codePointAt(0) || 0);
    if (codes.some((cp) => cp < 0x1f1e6 || cp > 0x1f1ff)) return "";
    return codes.map((cp) => String.fromCharCode(cp - 0x1f1e6 + 97)).join("");
  }

  /**
   * Génère le drapeau SVG via flag-icons (fi fi-xx) compatible Windows
   */
  function getFlagHtml(countryCode) {
    const code = String(countryCode || "").trim().toLowerCase();
    if (!/^[a-z]{2}$/.test(code)) {
      return '<span aria-hidden="true">🌍</span>';
    }
    return `<span class="fi fi-${code}" aria-hidden="true"></span>`;
  }

  function getOfferFlagHtml(offer) {
    const code = COUNTRY_ISO_MAP[offer.pays] || emojiFlagToIsoCode(offer.drapeau);
    return getFlagHtml(code);
  }

  // Correspondance Villes francisées -> Anglais
  const CITY_EN_MAP = {
    Pékin: "Beijing",
    Séoul: "Seoul",
    "Hô Chi Minh-Ville": "Ho Chi Minh City",
    Hanoï: "Hanoi",
    Singapour: "Singapore",
    Manille: "Manila",
    Dubaï: "Dubai",
    "Abou Dabi": "Abu Dhabi",
    Riyad: "Riyadh",
    Tanger: "Tangier",
    Fès: "Fez",
    "Le Cap": "Cape Town",
    "Le Caire": "Cairo",
    Alexandrie: "Alexandria",
    Alger: "Algiers",
    "Addis-Abeba": "Addis Ababa",
    "Port-Louis": "Port Louis",
    Londres: "London",
    Édimbourg: "Edinburgh",
    Barcelone: "Barcelona",
    Valence: "Valencia",
    Francfort: "Frankfurt",
    Hambourg: "Hamburg",
    Genève: "Geneva",
    Bruxelles: "Brussels",
    Lisbonne: "Lisbon",
    Copenhague: "Copenhagen",
    Varsovie: "Warsaw",
    Cracovie: "Krakow",
    Vienne: "Vienna",
    Bucarest: "Bucharest",
    Athènes: "Athens",
    Montréal: "Montreal",
    Philadelphie: "Philadelphia",
    Mexico: "Mexico City",
    Télétravail: "Remote",
  };

  // Correspondance Domaines (clé technique FR -> affichage EN)
  const DOMAIN_EN_MAP = {
    Informatique: "IT & Tech",
    Tech: "IT & Tech",
    "Business Development": "Business Development",
    Marketing: "Marketing",
    Design: "Design",
    "Jeux Vidéo": "Video Games",
    "Transport & Logistique": "Transport & Logistics",
    "Supply Chain": "Transport & Logistics",
    Finance: "Finance",
    "Mode & Luxe": "Fashion & Luxury",
    Autre: "Other",
  };

  function getInitialLanguage() {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY);
      if (saved === "en" || saved === "fr") {
        return saved;
      }
    } catch (_) {
      // Ignore si localStorage est désactivé
    }
    return "fr";
  }

  let currentLang = getInitialLanguage();

  function t(key) {
    return (translations[currentLang] && translations[currentLang][key]) || translations.fr[key] || key;
  }

  // =========================================================================
  // 2. FORMATEURS DYNAMIQUES D'AFFICHAGE (FR / EN)
  // =========================================================================

  function formatRegion(regionFr) {
    if (!regionFr) return "";
    if (currentLang === "en") {
      return REGION_EN_MAP[regionFr] || regionFr;
    }
    return regionFr;
  }

  function formatCountry(countryFr) {
    if (!countryFr) return "";
    if (currentLang === "en") {
      return COUNTRY_EN_MAP[countryFr] || countryFr;
    }
    return countryFr;
  }

  function formatCity(cityFr) {
    if (!cityFr) return "";
    if (currentLang === "en") {
      return CITY_EN_MAP[cityFr] || cityFr;
    }
    return cityFr;
  }

  function normalizeDomainKey(domainRaw) {
    if (!domainRaw) return "";
    if (domainRaw === "Tech") return "Informatique";
    if (domainRaw === "Supply Chain") return "Transport & Logistique";
    return domainRaw;
  }

  function formatDomain(domainFr) {
    if (!domainFr) return "";
    const normalized = normalizeDomainKey(domainFr);
    if (currentLang === "en") {
      return DOMAIN_EN_MAP[normalized] || normalized;
    }
    if (normalized === "Informatique") {
      return "Informatique & Tech";
    }
    return normalized;
  }

  function formatTitle(titleStr) {
    if (!titleStr || currentLang !== "en") return titleStr || "";
    return titleStr
      .replace(/\bÉté\b/g, "Summer")
      .replace(/\bHiver\b/g, "Winter")
      .replace(/\bPrintemps\b/g, "Spring")
      .replace(/\bAutomne\b/g, "Fall");
  }

  function formatDuration(dureeStr) {
    if (!dureeStr || currentLang !== "en") return dureeStr || "";
    if (/^non précisé$/i.test(dureeStr.trim())) return "Not specified";
    return dureeStr
      .replace(/(\d+)\s*à\s*(\d+)\s*mois/gi, "$1–$2 months")
      .replace(/\b1\s*mois\b/gi, "1 month")
      .replace(/(\d+)\s*mois\b/gi, "$1 months")
      .replace(/\bsem\./gi, "wks")
      .replace(/\bsemaines\b/gi, "weeks")
      .replace(/\bÉté\b/g, "Summer")
      .replace(/\bHiver\b/g, "Winter")
      .replace(/\bPrintemps\b/g, "Spring")
      .replace(/\bAutomne\b/g, "Fall");
  }

  function formatRemuneration(remStr) {
    if (!remStr || currentLang !== "en") return remStr || "";
    return remStr
      .replace(/\/\s*mois\b/gi, "/ month")
      .replace(/\bRémunéré\b/gi, "Paid")
      .replace(/\baide logement\b/gi, "housing allowance")
      .replace(/\blogement\b/gi, "housing");
  }

  function formatPubDate(dateStr) {
    if (!dateStr || currentLang !== "en") return dateStr || "";
    const trimmed = dateStr.trim();

    if (/^aujourd'hui$/i.test(trimmed)) return "Today";
    if (/^hier$/i.test(trimmed)) return "Yesterday";
    if (/^récent$/i.test(trimmed)) return "Recent";
    if (/^il y a 1 jour$/i.test(trimmed)) return "1 day ago";

    const daysMatch = trimmed.match(/^il y a (\d+) jours$/i);
    if (daysMatch) return `${daysMatch[1]} days ago`;

    if (/^il y a 1 semaine$/i.test(trimmed)) return "1 week ago";
    const weeksMatch = trimmed.match(/^il y a (\d+) semaines$/i);
    if (weeksMatch) return `${weeksMatch[1]} weeks ago`;

    if (/^il y a 1 mois$/i.test(trimmed)) return "1 month ago";
    const monthsMatch = trimmed.match(/^il y a (\d+) mois$/i);
    if (monthsMatch) return `${monthsMatch[1]} months ago`;

    return trimmed;
  }

  function formatResultsCount(count) {
    if (currentLang === "en") {
      return `${count} ${count === 1 ? "internship" : "internships"} found`;
    }
    const plural = count > 1 ? "s" : "";
    return `${count} offre${plural} trouvée${plural}`;
  }

  function formatHeaderResultsCount(count) {
    if (currentLang === "en") {
      return `— ${count} ${count === 1 ? "offer" : "offers"}`;
    }
    const plural = count > 1 ? "s" : "";
    return `— ${count} offre${plural}`;
  }

  function updateResultsCounters(count) {
    if (resultsCount) {
      resultsCount.textContent = formatResultsCount(count);
    }
    if (offersHeaderCount) {
      offersHeaderCount.textContent = formatHeaderResultsCount(count);
      offersHeaderCount.hidden = false;
    }
    if (mobileApplyFiltersBtn) {
      mobileApplyFiltersBtn.textContent = t("mobileShowOffersBtn").replace(
        "{count}",
        String(count)
      );
    }
  }

  // =========================================================================
  // 3. SYNCHRONISATION DES MENUS DÉROULANTS & LANGUE (FR / EN)
  // =========================================================================

  function getOfferRegion(offer) {
    return offer.region || COUNTRY_REGIONS[offer.pays] || "Europe";
  }

  /**
   * Met à jour les boutons rapides .region-chip :
   * masque automatiquement tout continent ayant 0 offre dans allOffers.
   */
  function populateRegionFilter() {
    if (!isLoaded) return;

    const activeRegions = new Set(
      allOffers.map((offer) => getOfferRegion(offer)).filter(Boolean)
    );

    regionChips.forEach((chip) => {
      const reg = chip.dataset.region || "";
      chip.hidden = reg !== "" && !activeRegions.has(reg);
    });

    if (selectedRegion && !activeRegions.has(selectedRegion)) {
      selectedRegion = "";
    }
  }

  function syncRegionChipsVisual() {
    regionChips.forEach((chip) => {
      const isActive = (chip.dataset.region || "") === selectedRegion;
      chip.classList.toggle("is-active", isActive);
      chip.setAttribute("aria-pressed", String(isActive));
    });
  }

  /**
   * Reconstruit #countrySelect strictement à partir des pays ayant au moins 1 offre dans allOffers
   * (filtrés uniquement par le continent actif — jamais par Domaine, Durée, Mot-clé
   * ou Convention FR afin de préserver le déclenchement de l'état "0 résultat").
   */
  function populateCountrySelect() {
    const previousCountry = countrySelect.value;
    const activeRegion = selectedRegion;

    const countriesSet = new Set();
    allOffers.forEach((offer) => {
      if (!offer.pays) return;
      if (activeRegion && getOfferRegion(offer) !== activeRegion) return;
      countriesSet.add(offer.pays);
    });

    const sortedCountries = Array.from(countriesSet).sort((a, b) =>
      formatCountry(a).localeCompare(formatCountry(b), currentLang, { sensitivity: "base" })
    );

    countrySelect.innerHTML = "";
    const defaultOpt = document.createElement("option");
    defaultOpt.value = "";
    defaultOpt.textContent = t("filterCountryAll");
    countrySelect.appendChild(defaultOpt);

    sortedCountries.forEach((countryKey) => {
      const opt = document.createElement("option");
      opt.value = countryKey;
      opt.textContent = formatCountry(countryKey);
      countrySelect.appendChild(opt);
    });

    if (previousCountry && countriesSet.has(previousCountry)) {
      countrySelect.value = previousCountry;
    } else {
      countrySelect.value = "";
    }
  }

  function updateDomainSelectLabels() {
    const sectionDomainSelect = document.getElementById("sectionDomain");
    const selects = [domainSelect, emptyDomainSelect, sectionDomainSelect, modalDomainSelect].filter(
      Boolean
    );

    selects.forEach((sel) => {
      const currentVal = sel.value;
      Array.from(sel.options).forEach((opt) => {
        if (!opt.value) return;
        opt.textContent = formatDomain(opt.value);
      });
      sel.value = currentVal;
    });
  }

  function setLanguage(lang) {
    currentLang = lang === "en" ? "en" : "fr";

    try {
      localStorage.setItem(STORAGE_LANG_KEY, currentLang);
    } catch (_) {
      // Ignore si localStorage est restreint
    }

    document.documentElement.lang = currentLang;
    document.documentElement.dataset.lang = currentLang;
    document.title = t("pageTitle");

    if (langToggleBtn) {
      langToggleBtn.setAttribute("aria-label", t("langToggleAria"));
      langToggleBtn.querySelectorAll("[data-lang-choice]").forEach((el) => {
        el.classList.toggle("is-active", el.dataset.langChoice === currentLang);
      });
    }

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) {
        el.textContent = t(key);
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) {
        el.setAttribute("placeholder", t(key));
      }
    });

    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      if (key) {
        el.setAttribute("aria-label", t(key));
      }
    });

    if (regionChipEurope) {
      regionChipEurope.innerHTML = `[${getFlagHtml("eu")}${escapeHtml(t("regionChipEurope"))}]`;
    }
    if (conventionLabelText) {
      conventionLabelText.innerHTML = `${getFlagHtml("fr")}${escapeHtml(t("filterConventionLabel"))}`;
    }

    populateRegionFilter();
    populateCountrySelect();
    updateDomainSelectLabels();
    syncRegionChipsVisual();
    syncSuggestionChipsVisual();
    updateAdvancedToggleBtn();
    renderActiveFiltersBar();

    document.querySelectorAll(".form-feedback[data-feedback-key]").forEach((el) => {
      el.textContent = t(el.dataset.feedbackKey);
    });

    if (loadFailed) {
      renderLoadError();
    } else if (isLoaded) {
      applyFilters({ withLoading: false, resetPage: false });
    }
  }

  if (langToggleBtn) {
    langToggleBtn.addEventListener("click", () => {
      setLanguage(currentLang === "fr" ? "en" : "fr");
    });
  }

  // =========================================================================
  // 4. UTILITAIRES (Normalisation de texte & sécurité XSS)
  // =========================================================================

  function normalizeText(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
  }

  // =========================================================================
  // 4b. RECHERCHE SÉMANTIQUE BILINGUE (SYNONYMES, CLUSTERS & PERTINENCE)
  // =========================================================================

  const SEARCH_CLUSTERS = [
    // Marketing & Com
    [
      "marketing",
      "marketing digital",
      "digital marketing",
      "communication",
      "comm",
      "social media",
      "reseaux sociaux",
      "community manager",
      "content",
      "brand",
      "marque",
      "growth",
      "seo",
      "sea",
      "acquisition",
      "pr",
      "relations publiques",
      "media",
      "evenementiel",
      "events",
      "crm",
    ],
    // Commerce International & Supply Chain
    [
      "commerce international",
      "international business",
      "supply chain",
      "logistique",
      "logistics",
      "transport",
      "export",
      "import",
      "trade",
      "achats",
      "procurement",
      "purchasing",
      "operations",
      "ops",
      "freight",
      "shipping",
      "douane",
    ],
    // Business Dev & Vente
    [
      "business development",
      "bizdev",
      "bd",
      "sales",
      "vente",
      "commercial",
      "account manager",
      "account executive",
      "bdr",
      "sdr",
      "partnerships",
      "partenariats",
      "client",
      "customer success",
      "strategie",
      "strategy",
      "consulting",
      "conseil",
    ],
    // Finance & Audit
    [
      "finance",
      "financial",
      "audit",
      "comptabilite",
      "accounting",
      "controle de gestion",
      "controlling",
      "m&a",
      "investment",
      "banque",
      "banking",
      "vc",
      "private equity",
      "risk",
      "risque",
      "trading",
      "analyst",
      "analyste",
      "treasury",
    ],
    // Tech, Data & Produit
    [
      "tech",
      "informatique",
      "dev",
      "developpeur",
      "developer",
      "software",
      "engineer",
      "ingenieur",
      "web",
      "frontend",
      "backend",
      "fullstack",
      "data",
      "data analyst",
      "data science",
      "ia",
      "ai",
      "machine learning",
      "cyber",
      "cybersecurite",
      "security",
      "cloud",
      "product",
      "product manager",
      "pm",
      "it",
    ],
    // Design, Création & Vidéo
    [
      "design",
      "ux",
      "ui",
      "graphisme",
      "graphic",
      "motion",
      "video",
      "montage",
      "3d",
      "creative",
      "creatif",
      "direction artistique",
      "art director",
      "studio",
      "jeux video",
      "game",
      "gaming",
    ],
    // RH & Management
    [
      "rh",
      "ressources humaines",
      "hr",
      "human resources",
      "recrutement",
      "recruitment",
      "talent",
      "people",
      "management",
      "gestion de projet",
      "project manager",
      "pmo",
    ],
    // Droit, Géopolitique & Relations Internationales
    [
      "droit",
      "legal",
      "juridique",
      "compliance",
      "conformite",
      "relations internationales",
      "international relations",
      "geopolitique",
      "public affairs",
      "affaires publiques",
      "policy",
      "ngo",
      "ong",
      "esg",
      "rse",
      "sustainability",
      "developpement durable",
    ],
    // Mode & Luxe / Beauté / Retail
    [
      "mode",
      "fashion",
      "luxe",
      "luxury",
      "merchandising",
      "visual merchandising",
      "stylisme",
      "stylist",
      "textile",
      "apparel",
      "pret-a-porter",
      "rtw",
      "beaute",
      "beauty",
      "cosmetiques",
      "cosmetics",
      "retail",
      "travel retail",
      "boutique",
      "showroom",
      "maroquinerie",
      "joaillerie",
      "buying",
      "couture",
    ],
  ];

  const WHOLE_WORD_REGEX_CACHE = new Map();

  const SEARCH_STOP_WORDS = new Set([
    "stage",
    "stages",
    "internship",
    "intern",
    "licence",
    "bachelor",
    "master",
    "m1",
    "m2",
    "l1",
    "l2",
    "l3",
    "but",
    "bts",
    "ecole",
    "formation",
    "etudiant",
    "de",
    "du",
    "des",
    "la",
    "le",
    "les",
    "en",
    "et",
    "a",
    "pour",
    "dans",
  ]);

  // Passerelles Formation / Cursus -> Métiers et domaines compatibles
  const DEGREE_TO_KEYWORDS = [
    // Relations & Affaires Internationales / Géopolitique / LEA
    {
      triggers: [
        "relation",
        "international",
        "affair",
        "geopolit",
        "diplomat",
        "lea",
        "commerce",
      ],
      keywords: [
        "supply chain",
        "logistics",
        "logistique",
        "business development",
        "export",
        "import",
        "trade",
        "operations",
        "procurement",
        "achats",
        "risk",
        "risque",
        "consulting",
        "strategy",
        "public affairs",
        "compliance",
        "partnerships",
        "sales",
        "international",
      ],
    },
    // École de commerce / Management / Éco-Gestion
    {
      triggers: ["commerc", "gestion", "econom", "manag", "bba", "pge", "business"],
      keywords: [
        "business development",
        "sales",
        "marketing",
        "finance",
        "consulting",
        "strategy",
        "operations",
        "project manager",
        "account",
        "product",
        "analyst",
      ],
    },
    // Droit / Juridique / Sciences Po
    {
      triggers: ["droit", "jurid", "law", "polit", "science"],
      keywords: [
        "legal",
        "compliance",
        "risk",
        "public affairs",
        "policy",
        "contracts",
        "privacy",
        "esg",
        "rse",
        "governance",
      ],
    },
    // Communication / Marketing
    {
      triggers: ["communic", "market", "pub", "media", "journal"],
      keywords: [
        "marketing",
        "communication",
        "social media",
        "content",
        "brand",
        "growth",
        "pr",
        "events",
        "seo",
        "crm",
        "digital",
      ],
    },
    // Informatique / Ingénieur / Data
    {
      triggers: ["informat", "ingenieur", "dev", "code", "data", "cyber", "tech"],
      keywords: [
        "software",
        "developer",
        "engineer",
        "data",
        "ai",
        "cloud",
        "cyber",
        "security",
        "web",
        "frontend",
        "backend",
        "product",
        "it",
      ],
    },
    // Mode & Luxe / Stylisme / ESMOD / IFM
    {
      triggers: ["mode", "fashion", "luxe", "luxury", "stylis", "textil", "esmod", "ifm"],
      keywords: [
        "mode",
        "fashion",
        "luxe",
        "luxury",
        "merchandising",
        "visual merchandising",
        "stylist",
        "textile",
        "apparel",
        "rtw",
        "beauty",
        "cosmetics",
        "retail",
        "travel retail",
        "boutique",
        "showroom",
        "buying",
        "couture",
        "brand",
        "product development",
      ],
    },
  ];

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function tokenizeText(normalizedStr) {
    if (!normalizedStr) return [];
    return normalizedStr
      .replace(/\b[ld]['’]/g, "")
      .split(/[^a-z0-9&]+/)
      .filter(Boolean);
  }

  /**
   * Retire les terminaisons courantes en fin de mot (es, s, e, x) sur les mots de plus de 4 lettres
   * afin de rapprocher singulier/pluriel et variantes (ex. "relations internationales" -> "relation international").
   */
  function stemWord(word) {
    const w = normalizeText(word);
    if (w.length <= 4) {
      return w;
    }
    return w.replace(/(es|s|e|x)$/, "");
  }

  /**
   * Nettoie la requête utilisateur (suppression des mots parasites + extraction des tokens et stems).
   */
  function parseSearchQuery(rawInput) {
    const rawQuery = normalizeText(rawInput);
    if (!rawQuery) return null;

    const rawTokens = tokenizeText(rawQuery);
    const meaningfulTokens = rawTokens.filter((tok) => !SEARCH_STOP_WORDS.has(tok));
    const tokens = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;
    const cleanedQuery = tokens.length > 0 ? tokens.join(" ") : rawQuery;
    const stems = Array.from(new Set(tokens.map(stemWord)));

    return {
      rawQuery,
      cleanedQuery,
      tokens,
      stems,
    };
  }

  /**
   * Teste une correspondance sur frontières de mot (non alphanumériques)
   * afin d'éviter qu'un sigle court (ex. "it", "ai", "pr") ne matche dans un autre mot.
   */
  function matchesWholeWord(text, term) {
    let regex = WHOLE_WORD_REGEX_CACHE.get(term);
    if (!regex) {
      regex = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(term)}(?:$|[^a-z0-9])`);
      WHOLE_WORD_REGEX_CACHE.set(term, regex);
    }
    return regex.test(text);
  }

  function isShortOrAmbiguousTerm(term) {
    return term.length <= 3 || term === "comm";
  }

  function matchesSearchTerm(text, term) {
    if (isShortOrAmbiguousTerm(term)) {
      return matchesWholeWord(text, term);
    }
    return text.includes(term);
  }

  function startsWordIn(text, prefix) {
    const regex = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(prefix)}`);
    return regex.test(text);
  }

  /**
   * Retourne tous les mots-clés synonymes des clusters correspondant à la requête analysée.
   */
  function getAssociatedKeywords(parsedQuery) {
    if (!parsedQuery) return [];

    const { cleanedQuery, tokens, stems } = parsedQuery;
    const queryStemmedPhrase = tokens.map(stemWord).join(" ");
    const stemSet = new Set(stems);

    // Passe 1 : correspondance directe ou par stems sur les mots-clés du cluster
    let matchedClusters = SEARCH_CLUSTERS.filter((cluster) =>
      cluster.some((kw) => {
        if (kw === cleanedQuery || matchesSearchTerm(cleanedQuery, kw)) {
          return true;
        }
        const rawKwTokens = tokenizeText(kw);
        const meaningfulKwTokens = rawKwTokens.filter((tok) => !SEARCH_STOP_WORDS.has(tok));
        const kwTokens = meaningfulKwTokens.length > 0 ? meaningfulKwTokens : rawKwTokens;
        if (kwTokens.length === 0) return false;
        const kwStems = kwTokens.map(stemWord);
        if (kwStems.join(" ") === queryStemmedPhrase) {
          return true;
        }
        if (!isShortOrAmbiguousTerm(kw)) {
          return kwStems.every((st) => stemSet.has(st));
        }
        return false;
      })
    );

    // Passe 2 : secours par préfixe de mot lors de la saisie progressive (min. 4 caractères)
    if (matchedClusters.length === 0 && cleanedQuery.length >= 4) {
      matchedClusters = SEARCH_CLUSTERS.filter((cluster) =>
        cluster.some(
          (kw) =>
            startsWordIn(kw, cleanedQuery) ||
            (stems.length === 1 && stems[0].length >= 4 && startsWordIn(kw, stems[0]))
        )
      );
    }

    if (matchedClusters.length === 0) return [];

    const associatedSet = new Set();
    matchedClusters.forEach((cluster) => {
      cluster.forEach((kw) => associatedSet.add(kw));
    });
    return Array.from(associatedSet);
  }

  /**
   * Retourne les mots-clés métiers compatibles à partir de la table DEGREE_TO_KEYWORDS.
   */
  function getDegreeKeywords(parsedQuery) {
    if (!parsedQuery) return [];

    const { tokens, stems } = parsedQuery;
    const degreeSet = new Set();

    DEGREE_TO_KEYWORDS.forEach((entry) => {
      const matched = entry.triggers.some((trigger) => {
        if (trigger.length <= 3) {
          return tokens.includes(trigger) || stems.includes(trigger);
        }
        const triggerStem = stemWord(trigger);
        return (
          tokens.some((tok) => tok.startsWith(triggerStem)) ||
          stems.some((st) => st.startsWith(triggerStem))
        );
      });

      if (matched) {
        entry.keywords.forEach((kw) => degreeSet.add(kw));
      }
    });

    return Array.from(degreeSet);
  }

  function getCachedOfferSearchEntry(offer, offerRegion) {
    if (!offer._searchCache) {
      offer._searchCache = {};
    }
    let entry = offer._searchCache[currentLang];
    if (!entry) {
      const stack = getOfferSearchText(offer, offerRegion);
      const stems = new Set(tokenizeText(stack).map(stemWord));
      entry = { stack, stems };
      offer._searchCache[currentLang] = entry;
    }
    return entry;
  }

  function getOfferSearchText(offer, offerRegion) {
    const title = offer.titre || offer.title || "";
    const company = offer.entreprise || offer.company || "";
    const domain = offer.domaine || offer.domain || "";
    const city = offer.ville || offer.city || "";
    const country = offer.pays || offer.country || "";

    const countryEn = COUNTRY_EN_MAP[country] || "";
    const cityEn = CITY_EN_MAP[city] || "";
    const domainEn = DOMAIN_EN_MAP[domain] || "";
    const regionEn = REGION_EN_MAP[offerRegion] || "";

    return normalizeText(
      `${title} ${formatTitle(title)} ${company} ${domain} ${domainEn} ${city} ${cityEn} ${country} ${countryEn} ${offerRegion} ${regionEn}`
    );
  }

  /**
   * Calcule le score de pertinence d'une offre :
   *  - 3 : correspondance exacte sur la requête nettoyée ou tous ses stems
   *  - 2 : match via un synonyme direct dans SEARCH_CLUSTERS
   *  - 1 : match via un métier compatible de DEGREE_TO_KEYWORDS
   *  - 0 : aucun match
   */
  function computeSearchScore(searchableStack, offerStems, parsedQuery, clusterKeywords, degreeKeywords) {
    const { cleanedQuery, stems } = parsedQuery;
    const hasExpandedSearch = clusterKeywords.length > 0 || degreeKeywords.length > 0;

    const isDirectCleanedMatch =
      hasExpandedSearch && isShortOrAmbiguousTerm(cleanedQuery)
        ? matchesWholeWord(searchableStack, cleanedQuery)
        : searchableStack.includes(cleanedQuery);

    const hasAllStems = stems.length > 0 && stems.every((st) => offerStems.has(st));

    if (isDirectCleanedMatch || hasAllStems) {
      return 3;
    }

    if (
      clusterKeywords.length > 0 &&
      clusterKeywords.some((kw) => matchesSearchTerm(searchableStack, kw))
    ) {
      return 2;
    }

    if (
      degreeKeywords.length > 0 &&
      degreeKeywords.some((kw) => matchesSearchTerm(searchableStack, kw))
    ) {
      return 1;
    }

    return 0;
  }

  // =========================================================================
  // 5. CHARGEMENT DES DONNÉES (offres.json)
  // =========================================================================

  function renderLoadError() {
    if (resultsCount) {
      resultsCount.textContent = t("resultsError");
    }
    if (offersHeaderCount) {
      offersHeaderCount.textContent = "";
      offersHeaderCount.hidden = true;
    }
    if (filterLoadingState) filterLoadingState.hidden = true;
    if (paginationBar) {
      paginationBar.innerHTML = "";
      paginationBar.hidden = true;
    }
    offersGrid.hidden = false;
    emptyState.hidden = true;
    offersGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <div class="empty-state-icon">⚠️</div>
        <h2 class="empty-state-title">${escapeHtml(t("fileProtocolTitle"))}</h2>
        <p class="empty-state-text">${t("fileProtocolHtml")}</p>
      </div>
    `;
  }

  async function loadOffers() {
    try {
      const response = await fetch("./offres.json");
      if (!response.ok) {
        throw new Error(`Erreur HTTP ${response.status}`);
      }

      const data = await response.json();
      allOffers = Array.isArray(data) ? data : [];
      allOffers.forEach((offer) => {
        offer._qualityScore = computeOfferQualityScore(offer);
      });
      isLoaded = true;
      loadFailed = false;

      syncSelectOptionsWithData(allOffers);
      const restored = restoreInitialFilterState();
      if (!restored) {
        applyFilters({ withLoading: false, resetPage: true });
      }
    } catch (error) {
      console.error("[CapStage] Impossible de charger offres.json :", error);
      loadFailed = true;
      renderLoadError();
    }
  }

  function syncSelectOptionsWithData(offers) {
    const existingDomains = new Set(
      Array.from(domainSelect.options).map((opt) => opt.value)
    );

    offers.forEach((offer) => {
      if (offer.pays) {
        if (offer.region && !COUNTRY_REGIONS[offer.pays]) {
          COUNTRY_REGIONS[offer.pays] = offer.region;
        }
      }

      if (offer.domaine) {
        offer.domaine = normalizeDomainKey(offer.domaine);
      }

      if (offer.domaine && !existingDomains.has(offer.domaine)) {
        const option = document.createElement("option");
        option.value = offer.domaine;
        option.textContent = formatDomain(offer.domaine);
        domainSelect.appendChild(option);
        existingDomains.add(offer.domaine);
      }
    });

    populateRegionFilter();
    populateCountrySelect();
    updateDomainSelectLabels();
    syncRegionChipsVisual();
    syncSuggestionChipsVisual();
    updateAdvancedToggleBtn();
    renderActiveFiltersBar();
  }

  // =========================================================================
  // 6. FILTRAGE EN TEMPS RÉEL & AFFICHAGE DES CARTES
  // =========================================================================

  function isDurationUnspecified(offer) {
    return !offer.duree || /^non pr[eé]cis[eé]$/i.test(String(offer.duree).trim());
  }

  function detectOfferScriptTag(offer) {
    const title = String((offer && offer.titre) || "");
    if (/[\uac00-\ud7af]/.test(title)) {
      return "badgeLangKorean";
    }
    if (/[\u3040-\u30ff]/.test(title) || (/[\u4e00-\u9faf]/.test(title) && offer && offer.pays === "Japon")) {
      return "badgeLangJapanese";
    }
    if (/实习/.test(title) || (/[\u4e00-\u9faf]/.test(title) && offer && offer.pays === "Chine")) {
      return "badgeLangChinese";
    }
    return null;
  }

  function parseFreshnessScore(dateStr) {
    const norm = normalizeText(dateStr);
    if (!norm) return 8;
    if (norm.includes("aujourd")) return 30;
    const dayMatch = norm.match(/(\d+)\s*jour/);
    if (dayMatch) {
      const days = Number(dayMatch[1]);
      if (days <= 2) return 24;
      return 18;
    }
    const weekMatch = norm.match(/(\d+)\s*semaine/);
    if (weekMatch) {
      const weeks = Number(weekMatch[1]);
      return weeks <= 1 ? 12 : 6;
    }
    return 8;
  }

  function computeOfferQualityScore(offer) {
    let q = parseFreshnessScore(offer.datePublication);
    if (!detectOfferScriptTag(offer)) q += 22;
    if (offer.conventionFr) q += 12;
    if (!isDurationUnspecified(offer)) q += 10;
    if (offer.remuneration && String(offer.remuneration).trim() !== "" && !isUnpaidOffer(offer)) {
      q += 10;
    }
    if (normalizeDomainKey(offer.domaine) !== "Autre") q += 6;
    return q;
  }

  function diversifyTopCompanies(offers, windowSize = 18) {
    if (offers.length <= 3) return offers;
    const primary = [];
    const deferred = [];
    const seenCompanies = new Set();

    for (let i = 0; i < offers.length; i++) {
      const offer = offers[i];
      const compKey = normalizeText(offer.entreprise || "");
      if (primary.length < windowSize && compKey && seenCompanies.has(compKey)) {
        deferred.push(offer);
      } else {
        primary.push(offer);
        if (compKey) seenCompanies.add(compKey);
      }
    }
    return primary.concat(deferred);
  }

  const STATE_PARAM_KEYS = [
    "q",
    "region",
    "country",
    "domain",
    "duration",
    "dur_unspec",
    "conv",
    "salary",
    "level",
    "lang_offer",
    "page",
  ];

  function buildFilterStateParams() {
    const params = new URLSearchParams();
    const q = searchInput.value.trim();
    if (q) params.set("q", q);
    if (selectedRegion) params.set("region", selectedRegion);
    if (countrySelect.value) params.set("country", countrySelect.value);
    if (domainSelect.value) params.set("domain", domainSelect.value);
    if (durationSelect.value) {
      params.set("duration", durationSelect.value);
      if (includeUnspecifiedDuration) params.set("dur_unspec", "1");
    }
    if (conventionCheckbox.checked) params.set("conv", "1");
    if (salarySelect && salarySelect.value) params.set("salary", salarySelect.value);
    if (levelSelect && levelSelect.value) params.set("level", levelSelect.value);
    if (languageSelect && languageSelect.value) params.set("lang_offer", languageSelect.value);
    if (currentPage > 1) params.set("page", String(currentPage));
    return params;
  }

  function syncUrlAndSessionState() {
    if (!isLoaded || isRestoringState) return;
    const params = buildFilterStateParams();
    const queryStr = params.toString();
    const hash = window.location.hash || "";
    const nextUrl = `${window.location.pathname}${queryStr ? `?${queryStr}` : ""}${hash}`;
    try {
      window.history.replaceState(null, "", nextUrl);
    } catch (_) {
      // Ignore si replaceState est restreint
    }
    try {
      if (queryStr) {
        sessionStorage.setItem(STORAGE_OFFERS_STATE_KEY, queryStr);
      } else {
        sessionStorage.removeItem(STORAGE_OFFERS_STATE_KEY);
      }
    } catch (_) {
      // Ignore si sessionStorage est restreint
    }
  }

  function applyStateFromQueryString(queryStr) {
    const params = new URLSearchParams(queryStr);
    const hasAnyKnownParam = STATE_PARAM_KEYS.some((k) => params.has(k));
    if (!hasAnyKnownParam) return false;

    isRestoringState = true;
    try {
      searchInput.value = params.get("q") || "";
      const nextRegion = params.get("region") || "";
      selectedRegion = REGION_EN_MAP[nextRegion] ? nextRegion : "";
      populateCountrySelect();

      const nextCountry = params.get("country") || "";
      if (nextCountry && Array.from(countrySelect.options).some((o) => o.value === nextCountry)) {
        countrySelect.value = nextCountry;
      } else {
        countrySelect.value = "";
      }

      const nextDomain = normalizeDomainKey(params.get("domain") || "");
      if (nextDomain && Array.from(domainSelect.options).some((o) => o.value === nextDomain)) {
        domainSelect.value = nextDomain;
      } else {
        domainSelect.value = "";
      }

      const nextDuration = params.get("duration") || "";
      if (nextDuration && Array.from(durationSelect.options).some((o) => o.value === nextDuration)) {
        durationSelect.value = nextDuration;
        includeUnspecifiedDuration = params.get("dur_unspec") === "1";
      } else {
        durationSelect.value = "";
        includeUnspecifiedDuration = false;
      }

      conventionCheckbox.checked = params.get("conv") === "1";

      if (salarySelect) {
        const v = params.get("salary") || "";
        salarySelect.value = Array.from(salarySelect.options).some((o) => o.value === v) ? v : "";
      }
      if (levelSelect) {
        const v = params.get("level") || "";
        levelSelect.value = Array.from(levelSelect.options).some((o) => o.value === v) ? v : "";
      }
      if (languageSelect) {
        const v = params.get("lang_offer") || "";
        languageSelect.value = Array.from(languageSelect.options).some((o) => o.value === v) ? v : "";
      }

      if (getActiveAdvancedFiltersCount() > 0 && advancedFiltersPanel) {
        advancedFiltersPanel.hidden = false;
      }

      const parsedPage = parseInt(params.get("page") || "1", 10);
      currentPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

      syncRegionChipsVisual();
      syncSuggestionChipsVisual();
      updateAdvancedToggleBtn();
      updateMobileFiltersToggleBtn();
    } finally {
      isRestoringState = false;
    }

    applyFilters({ withLoading: false, resetPage: false });
    return true;
  }

  function restoreInitialFilterState() {
    const urlSearch = window.location.search.replace(/^\?/, "");
    if (urlSearch && applyStateFromQueryString(urlSearch)) {
      return true;
    }
    const cameFromCvStudio =
      window.location.hash === "#offres-db" ||
      (document.referrer && /\/cv\.html(\?|#|$)/i.test(document.referrer));
    try {
      if (cameFromCvStudio) {
        const saved = sessionStorage.getItem(STORAGE_OFFERS_STATE_KEY) || "";
        if (saved && applyStateFromQueryString(saved)) {
          return true;
        }
      } else {
        sessionStorage.removeItem(STORAGE_OFFERS_STATE_KEY);
      }
    } catch (_) {
      // Ignore si sessionStorage est restreint
    }
    return false;
  }

  window.addEventListener("popstate", () => {
    if (!isLoaded) return;
    const urlSearch = window.location.search.replace(/^\?/, "");
    if (!urlSearch) {
      isRestoringState = true;
      searchInput.value = "";
      selectedRegion = "";
      populateCountrySelect();
      countrySelect.value = "";
      domainSelect.value = "";
      durationSelect.value = "";
      includeUnspecifiedDuration = false;
      conventionCheckbox.checked = false;
      if (salarySelect) salarySelect.value = "";
      if (levelSelect) levelSelect.value = "";
      if (languageSelect) languageSelect.value = "";
      currentPage = 1;
      syncRegionChipsVisual();
      syncSuggestionChipsVisual();
      updateAdvancedToggleBtn();
      updateMobileFiltersToggleBtn();
      isRestoringState = false;
      applyFilters({ withLoading: false, resetPage: false });
      return;
    }
    applyStateFromQueryString(urlSearch);
  });

  const UNPAID_OFFER_RE = /\b(unpaid|non[\s-]+remunere[es]?)\b/i;

  const LEVEL_PATTERNS = {
    bachelor: /\b(bachelors?|undergrad|undergraduate|bs\/ms|licence|l3|hbo|mbo)\b/i,
    master: /\b(masters?|mba|ms\/phd|bs\/ms|pfe|fin\s+d\s*['’]?\s*etudes?|m1|m2)\b/i,
    phd: /\b(phd|ph\.?d|doctorat|doctoral)\b/i,
  };

  const LANGUAGE_PATTERNS = {
    fr: /\b(french|francais|français)\b/i,
    en: /\b(english|anglais)\b/i,
    de: /\b(german|allemand|deutsch|werkstudent|m\/w\/d)\b/i,
    es: /\b(spanish|espagnol)\b/i,
    it: /\b(italian|italien|italienische)\b/i,
    nl: /\b(dutch|neerlandais|nederlandse|meewerkstage)\b/i,
    ja: /\b(japanese|japonais)\b/i,
  };

  function isUnpaidOffer(offer) {
    const haystack = normalizeText(`${offer.titre || ""} ${offer.remuneration || ""}`);
    return UNPAID_OFFER_RE.test(haystack);
  }

  function matchesSalaryFilter(offer, salaryMode) {
    if (!salaryMode) return true;
    const hasRemuneration = Boolean(offer.remuneration && String(offer.remuneration).trim() !== "");
    if (salaryMode === "specified") {
      return hasRemuneration && !isUnpaidOffer(offer);
    }
    if (salaryMode === "exclude_unpaid") {
      return !isUnpaidOffer(offer);
    }
    if (salaryMode === "unspecified") {
      return !hasRemuneration && !isUnpaidOffer(offer);
    }
    return true;
  }

  function matchesLevel(offer, level) {
    if (!level) return true;
    if (level === "unspecified") {
      const hasExplicitLevel = Array.isArray(offer.niveau)
        ? offer.niveau.some((item) => String(item || "").trim() !== "")
        : Boolean(offer.niveau && String(offer.niveau).trim() !== "");
      if (hasExplicitLevel) return false;
      return !Object.keys(LEVEL_PATTERNS).some((key) => matchesLevel(offer, key));
    }
    const pattern = LEVEL_PATTERNS[level];
    if (!pattern) return true;
    const levelRaw = Array.isArray(offer.niveau) ? offer.niveau.join(" ") : offer.niveau || "";
    const haystack = normalizeText(`${offer.titre || ""} ${levelRaw}`);
    return pattern.test(haystack);
  }

  function matchesLanguage(offer, lang) {
    if (!lang) return true;
    if (lang === "unspecified") {
      const hasExplicitLangues = Array.isArray(offer.langues)
        ? offer.langues.some((item) => String(item || "").trim() !== "")
        : Boolean(offer.langues && String(offer.langues).trim() !== "");
      if (hasExplicitLangues) return false;
      return !Object.keys(LANGUAGE_PATTERNS).some((key) => matchesLanguage(offer, key));
    }
    if (
      Array.isArray(offer.langues) &&
      offer.langues.some((item) => normalizeText(item) === lang)
    ) {
      return true;
    }
    const pattern = LANGUAGE_PATTERNS[lang];
    if (!pattern) return true;
    if (lang === "ja" && /[\u3040-\u30ff]/.test(String(offer.titre || ""))) {
      return true;
    }
    const languesRaw = Array.isArray(offer.langues)
      ? offer.langues.join(" ")
      : offer.langues || "";
    const haystack = normalizeText(`${offer.titre || ""} ${languesRaw}`);
    return pattern.test(haystack);
  }

  function getActiveAdvancedFiltersCount() {
    let count = 0;
    if (salarySelect && salarySelect.value !== "") count += 1;
    if (levelSelect && levelSelect.value !== "") count += 1;
    if (languageSelect && languageSelect.value !== "") count += 1;
    return count;
  }

  function getActiveSecondaryFiltersCount() {
    let count = getActiveAdvancedFiltersCount();
    if (countrySelect && countrySelect.value !== "") count += 1;
    if (domainSelect && domainSelect.value !== "") count += 1;
    if (durationSelect && durationSelect.value !== "") count += 1;
    if (conventionCheckbox && conventionCheckbox.checked) count += 1;
    return count;
  }

  function updateMobileFiltersToggleBtn() {
    if (!mobileFiltersToggleBtn || !mobileCollapsibleFilters) return;
    const isOpen = mobileCollapsibleFilters.classList.contains("is-open");
    const activeCount = getActiveSecondaryFiltersCount();
    if (isOpen) {
      mobileFiltersToggleBtn.textContent = `[− ${t("mobileFiltersHide")}]`;
    } else {
      const countSuffix = activeCount > 0 ? ` (${activeCount})` : "";
      mobileFiltersToggleBtn.textContent = `[⚙ ${t("mobileFiltersLabel")}${countSuffix}]`;
    }
    mobileFiltersToggleBtn.setAttribute("aria-expanded", String(isOpen));
    mobileFiltersToggleBtn.classList.toggle("has-active", activeCount > 0);
  }

  function updateAdvancedToggleBtn() {
    if (toggleAdvancedFiltersBtn && advancedFiltersPanel) {
      const isOpen = !advancedFiltersPanel.hidden;
      const activeCount = getActiveAdvancedFiltersCount();
      const symbol = isOpen ? "−" : "+";
      const countSuffix = activeCount > 0 ? ` (${activeCount})` : "";
      toggleAdvancedFiltersBtn.textContent = `[${symbol} ${t("advancedFiltersTitle")}${countSuffix}]`;
      toggleAdvancedFiltersBtn.setAttribute("aria-expanded", String(isOpen));
      toggleAdvancedFiltersBtn.classList.toggle("has-active", activeCount > 0);
    }
    updateMobileFiltersToggleBtn();
  }

  function getSelectedOptionLabel(selectEl) {
    if (!selectEl || selectEl.selectedIndex < 0) return "";
    const opt = selectEl.options[selectEl.selectedIndex];
    return opt ? String(opt.textContent || "").trim() : "";
  }

  function getCvLinkForCountry(countryName) {
    const key = normalizeText(countryName);
    if (!key) return null;

    if (["etats-unis", "etats unis", "united states", "usa", "canada"].includes(key)) {
      return {
        url: "cv.html?model=us-ca",
        labelFr: "📄 Modèle CV US / Canada →",
        labelEn: "📄 US / Canada CV template →",
      };
    }
    if (
      [
        "royaume-uni",
        "royaume uni",
        "united kingdom",
        "uk",
        "australie",
        "australia",
        "nouvelle-zelande",
        "nouvelle zelande",
        "new zealand",
        "irlande",
        "ireland",
        "afrique du sud",
        "south africa",
      ].includes(key)
    ) {
      return {
        url: "cv.html?model=uk-au",
        labelFr: "📄 Modèle CV UK / Australie →",
        labelEn: "📄 UK / Australia CV template →",
      };
    }
    if (["japon", "japan"].includes(key)) {
      return {
        url: "cv.html?model=jp",
        labelFr: "📄 Modèle CV Japon →",
        labelEn: "📄 Japan CV template →",
      };
    }
    if (["coree du sud", "south korea", "korea"].includes(key)) {
      return {
        url: "cv.html?model=kr",
        labelFr: "📄 Modèle CV Corée du Sud →",
        labelEn: "📄 South Korea CV template →",
      };
    }
    if (["allemagne", "germany", "suisse", "switzerland", "autriche", "austria"].includes(key)) {
      return {
        url: "cv.html?model=dach",
        labelFr: "📄 Modèle CV Allemagne / Suisse →",
        labelEn: "📄 Germany / Switzerland CV template →",
      };
    }
    if (["thailande", "thailand"].includes(key)) {
      return {
        url: "cv.html?model=sea&sub=th",
        labelFr: "📄 Modèle CV Thaïlande →",
        labelEn: "📄 Thailand CV template →",
      };
    }
    if (["malaisie", "malaysia"].includes(key)) {
      return {
        url: "cv.html?model=sea&sub=my",
        labelFr: "📄 Modèle CV Malaisie →",
        labelEn: "📄 Malaysia CV template →",
      };
    }
    if (["vietnam", "viet nam"].includes(key)) {
      return {
        url: "cv.html?model=sea&sub=vn",
        labelFr: "📄 Modèle CV Vietnam →",
        labelEn: "📄 Vietnam CV template →",
      };
    }
    if (["indonesie", "indonesia"].includes(key)) {
      return {
        url: "cv.html?model=sea&sub=id",
        labelFr: "📄 Modèle CV Indonésie →",
        labelEn: "📄 Indonesia CV template →",
      };
    }
    if (["philippines", "cambodge", "cambodia"].includes(key)) {
      return {
        url: "cv.html?model=sea",
        labelFr: "📄 Modèle CV Asie du Sud-Est →",
        labelEn: "📄 Southeast Asia CV template →",
      };
    }
    if (
      [
        "singapour",
        "singapore",
        "emirats arabes unis",
        "united arab emirates",
        "pays-bas",
        "pays bas",
        "netherlands",
        "suede",
        "sweden",
        "danemark",
        "denmark",
        "norvege",
        "norway",
        "finlande",
        "finland",
        "hong kong",
        "bresil",
        "brazil",
        "mexique",
        "mexico",
        "colombie",
        "colombia",
        "chili",
        "chile",
        "argentine",
        "argentina",
      ].includes(key)
    ) {
      return {
        url: "cv.html?model=us-ca",
        labelFr: "📄 Modèle CV International (ATS) →",
        labelEn: "📄 International ATS CV template →",
      };
    }

    return {
      url: "cv.html",
      labelFr: "📄 Voir les modèles de CV →",
      labelEn: "📄 Browse CV templates →",
    };
  }

  function renderActiveFiltersBar() {
    if (!activeFiltersBar) return;

    const tags = [];
    const sep = currentLang === "fr" ? " : " : ": ";
    const rawQuery = searchInput.value.trim();

    if (rawQuery) {
      let inferredCvLink = null;
      if (!countrySelect.value) {
        const matchedPlace = findKnownPlaceLabel(rawQuery);
        if (matchedPlace && !Object.values(REGION_EN_MAP).includes(matchedPlace) && !REGION_EN_MAP[matchedPlace]) {
          inferredCvLink = getCvLinkForCountry(matchedPlace);
        } else if (currentFilteredOffers.length > 0) {
          const uniqueCountries = new Set(
            currentFilteredOffers.map((o) => o.pays).filter(Boolean)
          );
          if (uniqueCountries.size === 1) {
            inferredCvLink = getCvLinkForCountry(Array.from(uniqueCountries)[0]);
          }
        }
      }
      tags.push({
        key: "search",
        label: `${t("activeFilterSearch")}${sep}« ${rawQuery} »`,
        cvLink: inferredCvLink,
      });
    }
    if (selectedRegion) {
      tags.push({
        key: "region",
        label: `${t("activeFilterRegion")}${sep}${formatRegion(selectedRegion)}`,
      });
    }
    if (countrySelect.value) {
      tags.push({
        key: "country",
        label: `${t("activeFilterCountry")}${sep}${formatCountry(countrySelect.value)}`,
        cvLink: getCvLinkForCountry(countrySelect.value),
      });
    }
    if (domainSelect.value) {
      tags.push({
        key: "domain",
        label: `${t("activeFilterDomain")}${sep}${formatDomain(domainSelect.value)}`,
      });
    }
    if (durationSelect.value) {
      tags.push({
        key: "duration",
        label: `${t("activeFilterDuration")}${sep}${getSelectedOptionLabel(durationSelect)}`,
      });
    }
    if (conventionCheckbox.checked) {
      tags.push({
        key: "convention",
        label: t("activeFilterConvention"),
      });
    }
    if (salarySelect && salarySelect.value) {
      tags.push({
        key: "salary",
        label: `${t("activeFilterSalary")}${sep}${getSelectedOptionLabel(salarySelect)}`,
      });
    }
    if (levelSelect && levelSelect.value) {
      tags.push({
        key: "level",
        label: `${t("activeFilterLevel")}${sep}${getSelectedOptionLabel(levelSelect)}`,
      });
    }
    if (languageSelect && languageSelect.value) {
      tags.push({
        key: "language",
        label: `${t("activeFilterLanguage")}${sep}${getSelectedOptionLabel(languageSelect)}`,
      });
    }

    if (tags.length === 0) {
      activeFiltersBar.innerHTML = "";
      activeFiltersBar.hidden = true;
      return;
    }

    const tagsHtml = tags
      .map((tag) => {
        const tagBtn = `<button type="button" class="active-filter-tag" data-clear-filter="${escapeHtml(tag.key)}" aria-label="${escapeHtml(`${t("activeFilterRemoveAria")} ${tag.label}`)}">[${escapeHtml(tag.label)} ×]</button>`;
        if ((tag.key === "country" || tag.key === "search") && tag.cvLink) {
          const cvLabel = currentLang === "en" ? tag.cvLink.labelEn : tag.cvLink.labelFr;
          return `${tagBtn}<a class="active-filter-cv-btn" href="${escapeHtml(tag.cvLink.url)}">${escapeHtml(cvLabel)}</a>`;
        }
        return tagBtn;
      })
      .join("");

    const resetBtnHtml = `<button type="button" class="active-filter-reset-btn" data-clear-filter="__all__">${escapeHtml(t("resetFilters"))}</button>`;
    activeFiltersBar.innerHTML = `<span class="active-filters-label">${escapeHtml(t("activeFiltersLabel"))}</span>${tagsHtml}${resetBtnHtml}`;
    activeFiltersBar.hidden = false;
  }

  function clearSingleFilter(filterKey) {
    switch (filterKey) {
      case "search":
        searchInput.value = "";
        syncSuggestionChipsVisual();
        break;
      case "region":
        selectedRegion = "";
        syncRegionChipsVisual();
        populateCountrySelect();
        break;
      case "country":
        countrySelect.value = "";
        break;
      case "domain":
        domainSelect.value = "";
        break;
      case "duration":
        durationSelect.value = "";
        includeUnspecifiedDuration = false;
        break;
      case "convention":
        conventionCheckbox.checked = false;
        break;
      case "salary":
        if (salarySelect) salarySelect.value = "";
        break;
      case "level":
        if (levelSelect) levelSelect.value = "";
        break;
      case "language":
        if (languageSelect) languageSelect.value = "";
        break;
      default:
        return;
    }
    updateAdvancedToggleBtn();
    triggerFilterChange();
  }

  function setHeroCollapsed(collapsed, { persist = true } = {}) {
    if (!heroWindow) return;
    heroWindow.classList.toggle("is-collapsed", collapsed);
    if (minimizeHeroBtn) {
      minimizeHeroBtn.setAttribute("aria-expanded", String(!collapsed));
    }
    if (expandHeroBtn) {
      expandHeroBtn.setAttribute("aria-expanded", String(!collapsed));
    }
    if (closeHeroBtn) {
      closeHeroBtn.setAttribute("aria-expanded", String(!collapsed));
    }
    if (persist) {
      try {
        localStorage.setItem(STORAGE_HERO_COLLAPSED_KEY, collapsed ? "1" : "0");
      } catch (_) {
        // Ignore si localStorage est restreint
      }
    }
  }

  function initCollapsibleHero() {
    if (!heroWindow) return;
    let savedCollapsed = false;
    try {
      savedCollapsed = localStorage.getItem(STORAGE_HERO_COLLAPSED_KEY) === "1";
    } catch (_) {
      savedCollapsed = false;
    }
    setHeroCollapsed(savedCollapsed, { persist: false });

    if (minimizeHeroBtn) {
      minimizeHeroBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        setHeroCollapsed(true);
      });
    }
    if (closeHeroBtn) {
      closeHeroBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        setHeroCollapsed(true);
      });
    }
    if (expandHeroBtn) {
      expandHeroBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        setHeroCollapsed(false);
      });
    }
    if (heroTitlebar) {
      heroTitlebar.addEventListener("click", () => {
        if (heroWindow.classList.contains("is-collapsed")) {
          setHeroCollapsed(false);
        }
      });
    }
  }

  function hasActiveFilters() {
    return (
      searchInput.value.trim() !== "" ||
      selectedRegion !== "" ||
      countrySelect.value !== "" ||
      domainSelect.value !== "" ||
      durationSelect.value !== "" ||
      conventionCheckbox.checked ||
      getActiveAdvancedFiltersCount() > 0
    );
  }

  function applyFilters({ withLoading = false, resetPage = false } = {}) {
    if (!isLoaded) return;

    const parsedQuery = parseSearchQuery(searchInput.value);
    const clusterKeywords = parsedQuery ? getAssociatedKeywords(parsedQuery) : [];
    const degreeKeywords = parsedQuery ? getDegreeKeywords(parsedQuery) : [];
    const selectedCountry = countrySelect.value;
    const selectedDomain = domainSelect.value;
    const selectedDuration = durationSelect.value;
    const onlyFrenchConvention = conventionCheckbox.checked;
    const selectedSalary = salarySelect ? salarySelect.value : "";
    const selectedLevel = levelSelect ? levelSelect.value : "";
    const selectedLanguage = languageSelect ? languageSelect.value : "";

    const exactScored = [];
    const unspecifiedDurationScored = [];

    for (const offer of allOffers) {
      const offerRegion = getOfferRegion(offer);

      // 1. Filtre Région / Continent
      if (selectedRegion && offerRegion !== selectedRegion) {
        continue;
      }

      // 2. Filtre Pays
      if (selectedCountry && offer.pays !== selectedCountry) {
        continue;
      }

      // 3. Filtre Domaine (normalise "Tech" -> "Informatique")
      if (
        selectedDomain &&
        normalizeDomainKey(offer.domaine) !== normalizeDomainKey(selectedDomain)
      ) {
        continue;
      }

      // 4. Filtre Durée (sépare clairement durées confirmées et durées non précisées)
      const durationUnspecified = isDurationUnspecified(offer);
      if (
        selectedDuration &&
        offer.dureeCategorie !== selectedDuration &&
        !durationUnspecified
      ) {
        continue;
      }

      // 5. Case à cocher Convention française uniquement
      if (onlyFrenchConvention && !offer.conventionFr) {
        continue;
      }

      // 5b. Filtres avancés (Rémunération, Niveau d'étude, Langue mentionnée)
      if (selectedSalary && !matchesSalaryFilter(offer, selectedSalary)) {
        continue;
      }
      if (selectedLevel && !matchesLevel(offer, selectedLevel)) {
        continue;
      }
      if (selectedLanguage && !matchesLanguage(offer, selectedLanguage)) {
        continue;
      }

      // 6. Recherche mot-clé bilingue avec stems, synonymes & passerelles formation (avec cache par offre)
      let score = 0;
      if (parsedQuery) {
        const { stack: searchableStack, stems: offerStems } = getCachedOfferSearchEntry(
          offer,
          offerRegion
        );
        score = computeSearchScore(
          searchableStack,
          offerStems,
          parsedQuery,
          clusterKeywords,
          degreeKeywords
        );
        if (score === 0) {
          continue;
        }
      }

      const qualityScore =
        typeof offer._qualityScore === "number"
          ? offer._qualityScore
          : computeOfferQualityScore(offer);
      const entry = { offer, score, qualityScore };

      if (selectedDuration && durationUnspecified) {
        unspecifiedDurationScored.push(entry);
      } else {
        exactScored.push(entry);
      }
    }

    const compareScored = (a, b) => {
      if (parsedQuery && b.score !== a.score) {
        return b.score - a.score;
      }
      return b.qualityScore - a.qualityScore;
    };

    exactScored.sort(compareScored);
    unspecifiedDurationScored.sort(compareScored);

    exactDurationMatchCount = exactScored.length;
    unspecifiedDurationPoolCount = unspecifiedDurationScored.length;
    autoFallbackUnspecifiedDuration =
      Boolean(selectedDuration) &&
      exactDurationMatchCount === 0 &&
      unspecifiedDurationPoolCount > 0;

    let finalOffers;
    if (!selectedDuration) {
      finalOffers = exactScored.map((item) => item.offer);
    } else if (includeUnspecifiedDuration || autoFallbackUnspecifiedDuration) {
      finalOffers = exactScored
        .map((item) => item.offer)
        .concat(unspecifiedDurationScored.map((item) => item.offer));
    } else {
      finalOffers = exactScored.map((item) => item.offer);
    }

    if (!parsedQuery && !selectedCountry) {
      if (selectedDuration && includeUnspecifiedDuration && exactDurationMatchCount > 0) {
        const head = diversifyTopCompanies(finalOffers.slice(0, exactDurationMatchCount), 18);
        const tail = diversifyTopCompanies(finalOffers.slice(exactDurationMatchCount), 18);
        finalOffers = head.concat(tail);
      } else {
        finalOffers = diversifyTopCompanies(finalOffers, 18);
      }
    }

    currentFilteredOffers = finalOffers;
    if (resetPage) {
      currentPage = 1;
    }

    if (filterLoadingState) {
      filterLoadingState.hidden = true;
    }

    updateToolbar(currentFilteredOffers.length);
    renderDurationFilterNotice();
    renderCurrentPage();

    if (withLoading && !prefersReducedMotion()) {
      triggerTitlebarFeedback();
    }
  }

  function triggerTitlebarFeedback() {
    if (!offersWindow) return;
    clearTimeout(feedbackFlashTimer);
    offersWindow.classList.remove("is-updating");
    void offersWindow.offsetWidth;
    offersWindow.classList.add("is-updating");
    feedbackFlashTimer = setTimeout(() => {
      offersWindow.classList.remove("is-updating");
      feedbackFlashTimer = null;
    }, FEEDBACK_FLASH_MS);
  }

  function updateToolbar(count) {
    updateResultsCounters(count);
    const activeFilters = hasActiveFilters();
    resetFiltersBtn.hidden = !activeFilters;
    if (filtersFooter) {
      filtersFooter.hidden = !activeFilters;
    }
    updateAdvancedToggleBtn();
    renderActiveFiltersBar();
  }

  function getPaginationTokens(page, totalPages) {
    if (window.innerWidth < 600) {
      if (totalPages <= 4) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
      }
      if (page <= 2) {
        return [1, 2, "...", totalPages];
      }
      if (page >= totalPages - 1) {
        return [1, "...", totalPages - 1, totalPages];
      }
      return [1, "...", page, "...", totalPages];
    }

    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (page <= 3) {
      return [1, 2, 3, 4, "...", totalPages];
    }
    if (page >= totalPages - 2) {
      return [1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, "...", page - 1, page, page + 1, "...", totalPages];
  }

  function renderDurationFilterNotice() {
    if (!durationFilterNotice) return;
    const selectedDuration = durationSelect.value;
    if (
      !selectedDuration ||
      (exactDurationMatchCount === 0 && unspecifiedDurationPoolCount === 0)
    ) {
      durationFilterNotice.innerHTML = "";
      durationFilterNotice.hidden = true;
      return;
    }

    const durationLabel = getSelectedOptionLabel(durationSelect);

    if (autoFallbackUnspecifiedDuration) {
      const msg = t("durationNoticeAutoFallback")
        .replace("{duration}", durationLabel)
        .replace("{unspec}", String(unspecifiedDurationPoolCount));
      durationFilterNotice.innerHTML = `<span class="duration-notice-text">${escapeHtml(msg)}</span>`;
      durationFilterNotice.hidden = false;
      return;
    }

    if (unspecifiedDurationPoolCount === 0) {
      const msg = t("durationNoticeStrict")
        .replace("{exact}", String(exactDurationMatchCount))
        .replace("{duration}", durationLabel);
      durationFilterNotice.innerHTML = `<span class="duration-notice-text">${escapeHtml(msg)}</span>`;
      durationFilterNotice.hidden = false;
      return;
    }

    const msgKey = includeUnspecifiedDuration ? "durationNoticeExpanded" : "durationNoticeStrict";
    const msg = t(msgKey)
      .replace("{exact}", String(exactDurationMatchCount))
      .replace("{duration}", durationLabel)
      .replace("{unspec}", String(unspecifiedDurationPoolCount));
    const btnLabel = (
      includeUnspecifiedDuration
        ? t("durationHideUnspecifiedBtn")
        : t("durationShowUnspecifiedBtn")
    ).replace("{unspec}", String(unspecifiedDurationPoolCount));

    durationFilterNotice.innerHTML = `
      <span class="duration-notice-text">${escapeHtml(msg)}</span>
      <button type="button" class="duration-notice-btn" data-toggle-unspecified-duration="1">
        ${escapeHtml(btnLabel)}
      </button>
    `;
    durationFilterNotice.hidden = false;
  }

  function renderCurrentPage() {
    if (currentFilteredOffers.length === 0) {
      currentPage = 1;
      syncUrlAndSessionState();
      offersGrid.innerHTML = "";
      offersGrid.hidden = true;
      if (paginationBar) {
        paginationBar.innerHTML = "";
        paginationBar.hidden = true;
      }
      showSmartEmptyState();
      return;
    }

    emptyState.hidden = true;

    const perPage = getOffersPerPage();
    const total = currentFilteredOffers.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    currentPage = Math.min(Math.max(1, currentPage), totalPages);
    syncUrlAndSessionState();

    const startIdx = (currentPage - 1) * perPage;
    const endIdx = Math.min(startIdx + perPage, total);
    const pageSlice = currentFilteredOffers.slice(startIdx, endIdx);

    const showUnspecifiedDivider =
      Boolean(durationSelect.value) &&
      includeUnspecifiedDuration &&
      exactDurationMatchCount > 0 &&
      unspecifiedDurationPoolCount > 0;

    const cardsHtml = [];
    pageSlice.forEach((offer, idx) => {
      const globalIdx = startIdx + idx;
      if (showUnspecifiedDivider && globalIdx === exactDurationMatchCount) {
        cardsHtml.push(
          `<div class="offers-grid-divider">${escapeHtml(t("durationGridDivider"))}</div>`
        );
      }
      cardsHtml.push(createOfferCardHtml(offer));
    });

    offersGrid.hidden = false;
    offersGrid.innerHTML = cardsHtml.join("");

    renderPagination(total, totalPages, startIdx + 1, endIdx, perPage);
  }

  function renderPagination(total, totalPages, startItem, endItem, perPage = getOffersPerPage()) {
    if (!paginationBar || total <= perPage || totalPages <= 1) {
      if (paginationBar) {
        paginationBar.innerHTML = "";
        paginationBar.hidden = true;
      }
      return;
    }

    const statusText = t("paginationStatus")
      .replace("{start}", String(startItem))
      .replace("{end}", String(endItem))
      .replace("{total}", String(total))
      .replace("{page}", String(currentPage))
      .replace("{pages}", String(totalPages));

    const tokens = getPaginationTokens(currentPage, totalPages);
    const pageButtonsHtml = tokens
      .map((token) => {
        if (token === "...") {
          return `<span class="page-ellipsis" aria-hidden="true">...</span>`;
        }
        const isActive = token === currentPage;
        return `<button type="button" class="page-btn ${isActive ? "is-active" : ""}" data-page="${token}" ${isActive ? 'aria-current="page"' : ""}>[${token}]</button>`;
      })
      .join("");

    paginationBar.innerHTML = `
      <div class="pagination-info">${escapeHtml(statusText)}</div>
      <div class="pagination-controls">
        <button
          type="button"
          class="page-btn page-btn-nav"
          data-page="${currentPage - 1}"
          ${currentPage === 1 ? "disabled" : ""}
        >
          ${escapeHtml(t("paginationPrev"))}
        </button>
        ${pageButtonsHtml}
        <button
          type="button"
          class="page-btn page-btn-nav"
          data-page="${currentPage + 1}"
          ${currentPage === totalPages ? "disabled" : ""}
        >
          ${escapeHtml(t("paginationNext"))}
        </button>
      </div>
    `;
    paginationBar.hidden = false;
  }

  function createOfferCardHtml(offer) {
    const displayTitle = formatTitle(offer.titre);
    const displayDomain = formatDomain(offer.domaine);
    const displayCity = formatCity(offer.ville);
    const displayCountry = formatCountry(offer.pays);
    const displayDuration = formatDuration(offer.duree);
    const displayRemuneration = formatRemuneration(offer.remuneration);
    const displayDate = formatPubDate(offer.datePublication);

    const durationUnspecified = isDurationUnspecified(offer);
    const durationHtml = !durationUnspecified
      ? `<span class="detail-chip detail-chip-duration">🗓️ ${escapeHtml(displayDuration)}</span>`
      : "";

    const remunerationHtml =
      displayRemuneration && displayRemuneration.trim() !== ""
        ? `<span class="detail-chip detail-chip-salary" title="${escapeHtml(t("salaryTooltip"))}">💶 ${escapeHtml(displayRemuneration)}</span>`
        : "";

    const badges = [];
    if (offer.conventionFr) {
      badges.push(`<span class="badge badge-convention">${escapeHtml(t("badgeConvention"))}</span>`);
    }
    if (offer.visaFacilite) {
      badges.push(`<span class="badge badge-visa">${escapeHtml(t("badgeVisa"))}</span>`);
    }
    if (offer.teletravailPartiel) {
      badges.push(`<span class="badge badge-remote">${escapeHtml(t("badgeRemote"))}</span>`);
    }
    const scriptLangKey = detectOfferScriptTag(offer);
    if (scriptLangKey) {
      badges.push(`<span class="badge badge-script-lang">${escapeHtml(t(scriptLangKey))}</span>`);
    }
    if (durationUnspecified) {
      badges.push(
        `<span class="badge badge-duration-unspecified">${escapeHtml(t("badgeDurationUnspecified"))}</span>`
      );
    }

    const badgesHtml =
      badges.length > 0 ? `<div class="offer-badges">${badges.join("")}</div>` : "";

    const normCity = normalizeText(displayCity);
    const normRawCity = normalizeText(offer.ville || "");
    const normCountryFr = normalizeText(offer.pays || "");
    const normCountryEn = normalizeText(COUNTRY_EN_MAP[offer.pays] || "");
    const normDisplayCountry = normalizeText(displayCountry);
    const isDuplicateCityCountry =
      !normCity ||
      normCity === normDisplayCountry ||
      normRawCity === normCountryFr ||
      (normCountryEn && normRawCity === normCountryEn);
    const locationText = isDuplicateCityCountry
      ? escapeHtml(displayCountry)
      : `${escapeHtml(displayCity)}, ${escapeHtml(displayCountry)}`;

    return `
      <article class="offer-card">
        <div class="offer-body">
          <div class="offer-top">
            <span class="domain-pill">${escapeHtml(displayDomain)}</span>
            ${
              displayDate
                ? `<span class="offer-date">${escapeHtml(displayDate)}</span>`
                : ""
            }
          </div>

          <h3 class="offer-title">${escapeHtml(displayTitle)}</h3>
          <p class="offer-company">${escapeHtml(offer.entreprise)}</p>

          <div class="offer-details">
            <span class="detail-chip">
              ${getOfferFlagHtml(offer)}${locationText}
            </span>
            ${durationHtml}
            ${remunerationHtml}
          </div>
        </div>

        ${badgesHtml}

        <div class="offer-footer">
          <a
            href="${escapeHtml(offer.url)}"
            target="_blank"
            rel="noopener"
            class="btn btn-primary offer-cta"
            data-offer-id="${escapeHtml(offer.id)}"
            data-offer-title="${escapeHtml(offer.titre)}"
            data-offer-company="${escapeHtml(offer.entreprise)}"
            data-offer-country="${escapeHtml(offer.pays)}"
            data-offer-domain="${escapeHtml(offer.domaine)}"
          >
            ${escapeHtml(t("cardCta"))}
          </a>
        </div>
      </article>
    `;
  }

  function findKnownPlaceLabel(rawText) {
    const norm = normalizeText(rawText);
    if (!norm || norm.length < 3) return "";
    for (const [frRegion, enRegion] of Object.entries(REGION_EN_MAP)) {
      if (normalizeText(frRegion) === norm || normalizeText(enRegion) === norm) {
        return formatRegion(frRegion);
      }
    }
    const allCountryKeys = new Set([
      ...Object.keys(COUNTRY_EN_MAP),
      ...Object.keys(COUNTRY_REGIONS),
    ]);
    for (const frCountry of allCountryKeys) {
      const enCountry = COUNTRY_EN_MAP[frCountry] || "";
      if (normalizeText(frCountry) === norm || (enCountry && normalizeText(enCountry) === norm)) {
        return formatCountry(frCountry);
      }
    }
    return "";
  }

  function showSmartEmptyState() {
    emptyState.hidden = false;

    if (countrySelect.value) {
      emptyCountryInput.value = formatCountry(countrySelect.value);
    } else if (selectedRegion) {
      emptyCountryInput.value = formatRegion(selectedRegion);
    } else if (searchInput.value.trim()) {
      const matchedPlace = findKnownPlaceLabel(searchInput.value.trim());
      if (matchedPlace) {
        emptyCountryInput.value = matchedPlace;
      }
    }

    if (domainSelect.value) {
      emptyDomainSelect.value = domainSelect.value;
    }

    const summaryParts = [
      `lang=${currentLang}`,
      searchInput.value.trim() ? `mot-clé="${searchInput.value.trim()}"` : null,
      selectedRegion ? `région="${selectedRegion}"` : null,
      countrySelect.value ? `pays="${countrySelect.value}"` : null,
      domainSelect.value ? `domaine="${domainSelect.value}"` : null,
      durationSelect.value ? `durée="${durationSelect.value}"` : null,
      conventionCheckbox.checked ? "convention_FR_uniquement=oui" : null,
      salarySelect && salarySelect.value ? `rémunération="${salarySelect.value}"` : null,
      levelSelect && levelSelect.value ? `niveau="${levelSelect.value}"` : null,
      languageSelect && languageSelect.value ? `langue_offre="${languageSelect.value}"` : null,
    ].filter(Boolean);

    emptySearchQueryInput.value = summaryParts.join(" | ");
  }

  function triggerFilterChange() {
    clearTimeout(searchDebounceTimer);
    applyFilters({ withLoading: true, resetPage: true });
  }

  function getSuggestionQuery(chip) {
    return String((chip && chip.textContent) || "")
      .replace(/^\s*\[|\]\s*$/g, "")
      .trim();
  }

  function syncSuggestionChipsVisual() {
    const currentNorm = normalizeText(searchInput.value);
    suggestionChips.forEach((chip) => {
      const chipQuery = normalizeText(getSuggestionQuery(chip));
      const isActive = currentNorm !== "" && currentNorm === chipQuery;
      chip.classList.toggle("is-active", isActive);
      chip.setAttribute("aria-pressed", String(isActive));
    });
  }

  function resetAllFilters() {
    clearTimeout(searchDebounceTimer);
    searchInput.value = "";
    selectedRegion = "";
    populateCountrySelect();
    countrySelect.value = "";
    domainSelect.value = "";
    durationSelect.value = "";
    includeUnspecifiedDuration = false;
    conventionCheckbox.checked = false;
    if (salarySelect) salarySelect.value = "";
    if (levelSelect) levelSelect.value = "";
    if (languageSelect) languageSelect.value = "";
    syncRegionChipsVisual();
    syncSuggestionChipsVisual();
    updateAdvancedToggleBtn();
    renderActiveFiltersBar();
    applyFilters({ withLoading: true, resetPage: true });
  }

  if (mobileFiltersToggleBtn && mobileCollapsibleFilters) {
    mobileFiltersToggleBtn.addEventListener("click", () => {
      mobileCollapsibleFilters.classList.toggle("is-open");
      updateMobileFiltersToggleBtn();
    });
  }

  if (mobileApplyFiltersBtn && mobileCollapsibleFilters) {
    mobileApplyFiltersBtn.addEventListener("click", () => {
      mobileCollapsibleFilters.classList.remove("is-open");
      updateMobileFiltersToggleBtn();
      if (offersSection) {
        offersSection.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
      }
    });
  }

  function updateRailEndFade(rail) {
    if (!rail) return;
    const isAtEnd =
      rail.scrollWidth <= rail.clientWidth + 4 ||
      rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8;
    rail.classList.toggle("is-scrolled-end", isAtEnd);
  }

  document.querySelectorAll(".region-shortcuts, .search-suggestions").forEach((rail) => {
    rail.addEventListener("scroll", () => updateRailEndFade(rail), { passive: true });
    window.addEventListener("resize", () => updateRailEndFade(rail), { passive: true });
    requestAnimationFrame(() => updateRailEndFade(rail));
  });

  if (scrollTopBtn) {
    const syncScrollTopVisibility = () => {
      scrollTopBtn.hidden = window.scrollY <= 520;
    };
    window.addEventListener("scroll", syncScrollTopVisibility, { passive: true });
    syncScrollTopVisibility();

    scrollTopBtn.addEventListener("click", () => {
      if (searchSection) {
        searchSection.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: getScrollBehavior() });
      }
    });
  }

  if (typeof window.matchMedia === "function") {
    let lastOffersPerPage = getOffersPerPage();
    let lastCompactPagination = window.innerWidth < 600;

    const handleBreakpointChange = () => {
      const nextPerPage = getOffersPerPage();
      const nextCompact = window.innerWidth < 600;
      if (nextPerPage === lastOffersPerPage && nextCompact === lastCompactPagination) {
        return;
      }
      lastOffersPerPage = nextPerPage;
      lastCompactPagination = nextCompact;

      if (isLoaded) {
        const totalPages = Math.max(1, Math.ceil(currentFilteredOffers.length / nextPerPage));
        currentPage = Math.min(Math.max(1, currentPage), totalPages);
        renderCurrentPage();
      }
    };

    [
      "(max-width: 599px)",
      "(max-width: 767px)",
      "(max-width: 1023px)",
      "(max-width: 1199px)",
      "(max-width: 1379px)",
    ].forEach((query) => {
      const mql = window.matchMedia(query);
      if (typeof mql.addEventListener === "function") {
        mql.addEventListener("change", handleBreakpointChange);
      } else if (typeof mql.addListener === "function") {
        mql.addListener(handleBreakpointChange);
      }
    });
  }

  function syncSearchSectionScrollHint() {
    if (!searchSection) return;
    const hasMore =
      window.innerWidth >= 1200 &&
      searchSection.scrollHeight - searchSection.scrollTop - searchSection.clientHeight > 6;
    searchSection.classList.toggle("has-scroll-more", hasMore);
  }

  if (searchSection) {
    searchSection.addEventListener("scroll", syncSearchSectionScrollHint, { passive: true });
    window.addEventListener("resize", syncSearchSectionScrollHint, { passive: true });
    syncSearchSectionScrollHint();
  }

  if (toggleAdvancedFiltersBtn && advancedFiltersPanel) {
    toggleAdvancedFiltersBtn.addEventListener("click", () => {
      advancedFiltersPanel.hidden = !advancedFiltersPanel.hidden;
      updateAdvancedToggleBtn();
      syncSearchSectionScrollHint();
    });
  }

  // Écouteurs suggestions rapides de recherche (clic sur une puce déjà active = désactivation)
  suggestionChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const queryText = getSuggestionQuery(chip);
      if (!queryText) return;
      const isAlreadyActive =
        normalizeText(searchInput.value) !== "" &&
        normalizeText(searchInput.value) === normalizeText(queryText);
      searchInput.value = isAlreadyActive ? "" : queryText;
      syncSuggestionChipsVisual();
      triggerFilterChange();
    });
  });

  // Écouteurs boutons rapides de continent
  regionChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const nextRegion = chip.dataset.region || "";
      if (nextRegion === selectedRegion) return;
      selectedRegion = nextRegion;
      syncRegionChipsVisual();
      populateCountrySelect();
      triggerFilterChange();
    });
  });

  // Écouteurs sur les autres filtres
  searchInput.addEventListener("input", () => {
    syncSuggestionChipsVisual();
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      applyFilters({ withLoading: true, resetPage: true });
    }, SEARCH_DEBOUNCE_MS);
  });
  countrySelect.addEventListener("change", triggerFilterChange);
  domainSelect.addEventListener("change", triggerFilterChange);
  durationSelect.addEventListener("change", () => {
    if (!durationSelect.value) {
      includeUnspecifiedDuration = false;
    }
    triggerFilterChange();
  });

  if (durationFilterNotice) {
    durationFilterNotice.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-toggle-unspecified-duration]");
      if (!btn) return;
      includeUnspecifiedDuration = !includeUnspecifiedDuration;
      applyFilters({ withLoading: false, resetPage: true });
    });
  }
  conventionCheckbox.addEventListener("change", triggerFilterChange);
  if (salarySelect) salarySelect.addEventListener("change", triggerFilterChange);
  if (levelSelect) levelSelect.addEventListener("change", triggerFilterChange);
  if (languageSelect) languageSelect.addEventListener("change", triggerFilterChange);
  resetFiltersBtn.addEventListener("click", resetAllFilters);
  emptyResetBtn.addEventListener("click", resetAllFilters);

  // Navigation de pagination rétro (18 offres/page + scroll doux en haut d'offres_stages.db)
  if (paginationBar) {
    paginationBar.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-page]");
      if (!btn || btn.disabled) return;
      const nextPage = Number(btn.dataset.page);
      if (!Number.isFinite(nextPage) || nextPage === currentPage) return;

      currentPage = nextPage;
      renderCurrentPage();

      if (offersSection) {
        offersSection.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
      }
    });
  }

  // =========================================================================
  // 7. TRACKING DES CLICS SUR LES OFFRES (Console + GA4 + Clarity)
  // =========================================================================

  function trackOfferClick(offerData) {
    console.log("[Analytics] Clic sortant sur une offre :", offerData);

    if (typeof window.gtag === "function") {
      window.gtag("event", "click_offre", {
        offer_id: offerData.id,
        offer_title: offerData.title,
        company: offerData.company,
        country: offerData.country,
        domain: offerData.domain,
        ui_language: currentLang,
        outbound_url: offerData.url,
      });
    }

    if (typeof window.clarity === "function") {
      window.clarity("set", "last_clicked_offer", `${offerData.company} - ${offerData.country}`);
      window.clarity("event", "click_offre");
    }
  }

  offersGrid.addEventListener("click", (event) => {
    const ctaLink = event.target.closest(".offer-cta");
    if (!ctaLink) return;

    trackOfferClick({
      id: ctaLink.dataset.offerId,
      title: ctaLink.dataset.offerTitle,
      company: ctaLink.dataset.offerCompany,
      country: ctaLink.dataset.offerCountry,
      domain: ctaLink.dataset.offerDomain,
      lang: currentLang,
      url: ctaLink.href,
      timestamp: new Date().toISOString(),
    });
  });

  // =========================================================================
  // 8. MODALE "RECEVOIR LES NOUVELLES OFFRES"
  // =========================================================================

  function openModal() {
    lastFocusedElement = document.activeElement;

    if (countrySelect.value && !modalCountryInput.value) {
      modalCountryInput.value = formatCountry(countrySelect.value);
    } else if (selectedRegion && !modalCountryInput.value) {
      modalCountryInput.value = formatRegion(selectedRegion);
    }
    if (domainSelect.value) {
      modalDomainSelect.value = domainSelect.value;
    }

    alertModal.hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(() => modalEmailInput.focus(), 50);
  }

  function closeModal() {
    alertModal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedElement) {
      lastFocusedElement.focus();
    }
  }

  openModalBtn.addEventListener("click", openModal);
  footerOpenModalBtn.addEventListener("click", openModal);
  closeModalBtn.addEventListener("click", closeModal);

  alertModal.addEventListener("click", (event) => {
    if (event.target === alertModal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (alertModal.hidden) return;
    if (event.key === "Escape") {
      closeModal();
      return;
    }
    if (event.key === "Tab") {
      const focusable = Array.from(
        alertModal.querySelectorAll(
          'button:not([disabled]), [href], input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!alertModal.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // =========================================================================
  // 9. GESTION DES FORMULAIRES FORMSPREE (Mode Démo + Mode Production AJAX)
  // =========================================================================

  const leadForms = document.querySelectorAll(".lead-form");

  leadForms.forEach((form) => {
    form.addEventListener("submit", async (event) => {
      const actionUrl = form.getAttribute("action") || "";
      const formData = new FormData(form);
      formData.append("langue_site", currentLang);
      const payload = Object.fromEntries(formData.entries());

      console.log("[Analytics] Inscription alerte e-mail :", payload);

      if (typeof window.gtag === "function") {
        window.gtag("event", "generate_lead", {
          country_target: payload.pays_souhaite,
          domain_target: payload.domaine,
          form_source: payload.source_formulaire,
          ui_language: currentLang,
        });
      }
      if (typeof window.clarity === "function") {
        window.clarity("event", "inscription_alerte_email");
      }

      if (actionUrl.includes("TON_ID_FORMSPREE")) {
        event.preventDefault();
        showFormFeedback(form, "formSuccessDemo", false);
        form.reset();
        return;
      }

      event.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      const submitI18nKey = submitBtn ? submitBtn.getAttribute("data-i18n") : null;

      try {
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = t("formSending");
        }

        const response = await fetch(actionUrl, {
          method: "POST",
          body: formData,
          headers: { Accept: "application/json" },
        });

        if (response.ok) {
          showFormFeedback(form, "formSuccessProd", false);
          form.reset();
        } else if (response.status === 429) {
          showFormFeedback(form, "formErrorRateLimit", true);
        } else if (response.status >= 400 && response.status < 500) {
          showFormFeedback(form, "formErrorValidation", true);
        } else {
          showFormFeedback(form, "formErrorNetwork", true);
        }
      } catch (err) {
        console.error("[CapStage] Erreur lors de l'envoi Formspree :", err);
        showFormFeedback(form, "formErrorNetwork", true);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitI18nKey ? t(submitI18nKey) : submitBtn.textContent;
        }
      }
    });
  });

  function showFormFeedback(form, feedbackKey, isError = false) {
    let feedbackEl = form.querySelector(".form-feedback");
    if (!feedbackEl) {
      feedbackEl = document.createElement("div");
      form.appendChild(feedbackEl);
    }
    feedbackEl.className = isError ? "form-feedback is-error" : "form-feedback";
    feedbackEl.setAttribute("role", isError ? "alert" : "status");
    feedbackEl.dataset.feedbackKey = feedbackKey;
    feedbackEl.textContent = t(feedbackKey);
  }

  if (activeFiltersBar) {
    activeFiltersBar.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-clear-filter]");
      if (!btn) return;
      if (btn.dataset.clearFilter === "__all__") {
        resetAllFilters();
        return;
      }
      clearSingleFilter(btn.dataset.clearFilter);
    });
  }

  // Initialisation de la fenêtre hero repliable, de la langue mémorisée (fr par défaut), puis chargement des offres
  initCollapsibleHero();
  setLanguage(currentLang);
  loadOffers();
});
