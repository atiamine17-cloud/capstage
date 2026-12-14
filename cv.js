/**
 * CapStage.OS — Studio CV Internationaux (cv.js)
 * Architecture de données normalisée (CV_MODELS) prête pour le comparateur (Étape 2),
 * rendu dynamique des 5 modèles + wireframes fidèles, copie presse-papiers,
 * modale d'alerte accessible & synchronisation bilingue FR/EN via localStorage.
 */

const CV_MODELS = [
  {
    id: "us-ca",
    flags: ["us", "ca"],
    templateUrl: "templates/CapStage_CV_US_Canada_ATS.docx",
    templateAltUrl: null,
    dualTrack: {
      isDual: false,
      note: {
        fr: "Dans ces pays, les entreprises locales comme les grandes multinationales attendent exactement le même format de CV.",
        en: "Both local companies and global multinationals expect the exact same CV format here.",
      },
    },
    specs: {
      photo: {
        status: "forbidden",
        fr: "Interdite (anti-discrimination)",
        en: "Forbidden (anti-discrimination)",
      },
      ageDob: {
        status: "forbidden",
        fr: "Interdit (ni âge, ni date de naissance)",
        en: "Forbidden (no age or DOB)",
      },
      length: {
        status: "strict",
        fr: "1 page stricte (format Letter / A4)",
        en: "Strict 1 page (US Letter / A4)",
      },
      atsStrictness: {
        status: "strict",
        fr: "Très stricte (1 colonne, zéro tableau)",
        en: "Very strict (1 column, no tables)",
      },
      coverLetter: {
        status: "optional",
        fr: "Optionnelle (sauf si demandée)",
        en: "Optional (unless requested)",
      },
      language: {
        status: "info",
        fr: "Anglais US / EN (ou FR au Québec)",
        en: "US/CA English (or French in Quebec)",
      },
      localVariant: {
        status: "info",
        fr: "Standard Harvard / Wall Street / Tech",
        en: "Harvard / Wall Street / Tech Resume",
      },
    },
    fr: {
      chipLabel: "US & Canada",
      title: "États-Unis & Canada",
      badge: "STANDARD ATS / HARVARD",
      summary:
        "Le format le plus normé au monde : 1 page ultra-dense, 1 colonne, zéro fioriture graphique et uniquement des réalisations chiffrées orientées impact.",
      mustHave: [
        "Format strict 1 colonne, police sobre (Calibri, Georgia, Times New Roman ou Garamond), sans icônes, ni barres de progression, ni colonnes multiples.",
        "Chaque expérience résumée en 3 à 4 puces formulées selon la méthode Action + Contexte + Résultat chiffré (ex. « Increased conversion by 18% »).",
        "Section « Education » placée tout en haut pour les étudiants, avec date de diplôme prévue (Expected Graduation) et cours majeurs (Relevant Coursework).",
        "Indiquer clairement son statut visa / autorisation de travail si pertinent (ex. « Eligible for J-1 Internship Visa » ou « EIC / Coop Permit »).",
      ],
      frenchTraps: [
        "Mettre une photo, son âge, sa date de naissance ou sa nationalité : aux US/Canada, cela peut entraîner un rejet automatique pour risque légal de discrimination.",
        "Utiliser un template Canva à 2 colonnes ou des jauges de compétences : les logiciels ATS (Greenhouse, Workday, Lever) mélangent le texte et réduisent ton score.",
        "Lister des tâches passives (« Participation à... », « Aide à... ») au lieu de verbes d'action et d'indicateurs mesurables.",
      ],
      diplomaTips: [
        "Licence / Bachelor (Bac+3) → Bachelor of Science (B.S.) ou Bachelor of Arts (B.A.) in [Field].",
        "Master / Programme Grande École (Bac+5) → Master of Science (M.Sc.) / Master in Management (MiM) — ajouter l'équivalence « Equivalent to US Master's Degree ».",
        "Classe Préparatoire (CPGE) → Intensive 2-Year Undergraduate Program in Economics / Mathematics (Classes Préparatoires) — valorise le classement/sélectivité en 1 ligne.",
        "Notes : ne convertis ton GPA sur 4.0 que s'il est fort (>= 3.5/4.0) ; sinon mentionne « Top 10% of class » ou « Honors (Mention Bien / Très Bien) ».",
      ],
      skeletonText: `FIRSTNAME LASTNAME
City, Country (Open to Relocation — Eligible for J-1 / Co-op Visa) | +33 6 XX XX XX XX | email@university.edu | linkedin.com/in/yourprofile | github.com/yourhandle

EDUCATION
Name of Your School / University — City, France
Master in Management / M.Sc. in [Field] (Expected Graduation: June 2027)
• Relevant Coursework: Corporate Finance, Supply Chain Analytics, International Strategy, Python for Data
• Honors / GPA: Top 10% of cohort (Mention Bien) — Exchange Semester at [Partner University]

EXPERIENCE
Company Name — City, Country
[Role Title] Intern | May 2026 – August 2026
• Analyzed [dataset / process / market] across X accounts, identifying $XXK in cost savings (or +XX% efficiency).
• Built and automated [tool / dashboard / workflow] using [Excel / SQL / Python / CRM], cutting weekly reporting time by XX%.
• Collaborated with cross-functional teams (Sales, Ops, Product) to launch [initiative] delivered X weeks ahead of schedule.

Previous Company or Student Organization — City, France
[Role Title] | Sept 2025 – April 2026
• Led [project / campaign / event] with a budget of €XX,XXX, engaging XXX+ participants.
• Negotiated partnerships with X corporate sponsors, increasing annual funding by XX%.

PROJECTS (Optional — strong for Tech / Data / Finance / Ops)
[Project Name] — [Tools used: Python, SQL, Tableau, Figma...]
• Designed and deployed [deliverable] solving [specific problem], achieving [quantified result].

SKILLS & LANGUAGES
• Technical: Excel (VBA, Pivot Tables), SQL, Python, Power BI, Salesforce, Figma
• Languages: French (Native), English (Fluent — C1 / TOEFL XXX), Spanish (Intermediate — B2)
• Interests: [2–3 specific, memorable interests]`,
    },
    en: {
      chipLabel: "US & Canada",
      title: "United States & Canada",
      badge: "ATS / HARVARD STANDARD",
      summary:
        "The strictest resume standard worldwide: a single dense column, zero visual fluff, strict 1-page limit, and quantified impact bullets.",
      mustHave: [
        "Strict 1-column layout with clean standard typography (Calibri, Georgia, Times New Roman, or Garamond) — no icons, skill bars, or multi-column boxes.",
        "3 to 4 bullet points per role built with Action Verb + Context + Quantified Impact (e.g., “Increased conversion by 18%”).",
        "Keep Education at the top as a student, listing Expected Graduation date and Relevant Coursework.",
        "State work authorization / visa track clearly if helpful (e.g., “Eligible for J-1 Internship Visa” or “IEC / Co-op Permit”).",
      ],
      frenchTraps: [
        "Adding a headshot, age, date of birth, or marital status: North American recruiters often reject these immediately to avoid anti-discrimination liability.",
        "Using two-column Canva templates or graphic skill meters: ATS parsers (Greenhouse, Workday, Lever) scramble columns and drop keywords.",
        "Writing passive duty lists (“Helped with...”, “Responsible for...”) instead of concrete outcomes and metrics.",
      ],
      diplomaTips: [
        "Licence (3-year degree) → Bachelor of Science (B.S.) or Bachelor of Arts (B.A.) in [Field].",
        "Master / Programme Grande École (5-year degree) → Master of Science (M.Sc.) or Master in Management (MiM).",
        "Classe Préparatoire (CPGE) → 2-Year Intensive Undergraduate Preparatory Program (Economics / Math / Engineering).",
        "Grades: list GPA only if strong (>= 3.5/4.0), otherwise highlight “Top 10% of class” or “With Honors”.",
      ],
      skeletonText: `FIRSTNAME LASTNAME
City, Country (Open to Relocation — Eligible for J-1 / Co-op Visa) | +33 6 XX XX XX XX | email@university.edu | linkedin.com/in/yourprofile | github.com/yourhandle

EDUCATION
Name of Your School / University — City, France
Master in Management / M.Sc. in [Field] (Expected Graduation: June 2027)
• Relevant Coursework: Corporate Finance, Supply Chain Analytics, International Strategy, Python for Data
• Honors / GPA: Top 10% of cohort — Exchange Semester at [Partner University]

EXPERIENCE
Company Name — City, Country
[Role Title] Intern | May 2026 – August 2026
• Analyzed [dataset / process / market] across X accounts, identifying $XXK in cost savings (or +XX% efficiency).
• Built and automated [tool / dashboard / workflow] using [Excel / SQL / Python / CRM], cutting weekly reporting time by XX%.
• Collaborated with cross-functional teams (Sales, Ops, Product) to launch [initiative] delivered X weeks ahead of schedule.

Previous Company or Student Organization — City, France
[Role Title] | Sept 2025 – April 2026
• Led [project / campaign / event] with a budget of €XX,XXX, engaging XXX+ participants.
• Negotiated partnerships with X corporate sponsors, increasing annual funding by XX%.

PROJECTS
[Project Name] — [Tools: Python, SQL, Tableau, Figma...]
• Designed and deployed [deliverable] solving [specific problem], achieving [quantified result].

SKILLS & LANGUAGES
• Technical: Excel (VBA, Pivot Tables), SQL, Python, Power BI, Salesforce, Figma
• Languages: French (Native), English (Fluent — C1 / TOEFL XXX), Spanish (Intermediate — B2)
• Interests: [2–3 specific, genuine interests]`,
    },
  },
  {
    id: "uk-au",
    flags: ["gb", "au"],
    templateUrl: "templates/CapStage_CV_UK_Australia.docx",
    templateAltUrl: null,
    dualTrack: {
      isDual: false,
      note: {
        fr: "Dans ces pays, les entreprises locales comme les grandes multinationales attendent exactement le même format de CV.",
        en: "Both local companies and global multinationals expect the exact same CV format here.",
      },
    },
    specs: {
      photo: {
        status: "forbidden",
        fr: "Interdite (égalité des chances)",
        en: "Forbidden (equal opportunity)",
      },
      ageDob: {
        status: "forbidden",
        fr: "Interdit (ne pas mentionner)",
        en: "Forbidden (do not include)",
      },
      length: {
        status: "moderate",
        fr: "1 page stage (jusqu'à 2 pages max)",
        en: "1 page for interns (max 2 pages)",
      },
      atsStrictness: {
        status: "strict",
        fr: "Élevée (format épuré A4)",
        en: "High (clean A4 layout)",
      },
      coverLetter: {
        status: "optional",
        fr: "Souvent appréciée (UK Graduate / AU)",
        en: "Often appreciated (UK / AU)",
      },
      language: {
        status: "info",
        fr: "Anglais britannique / australien (UK/AU)",
        en: "British / Australian English",
      },
      localVariant: {
        status: "info",
        fr: "CV Commonwealth (Personal Profile)",
        en: "Commonwealth CV (Personal Profile)",
      },
    },
    fr: {
      chipLabel: "UK & Australie",
      title: "Royaume-Uni & Australie",
      badge: "STANDARD COMMONWEALTH",
      summary:
        "Très proche du standard anglo-saxon (zéro photo, zéro âge), mais avec un court encart « Personal Profile » en tête, l'orthographe britannique (UK/AU) et un format A4.",
      mustHave: [
        "Ajouter un paragraphe « Personal Profile » (3 lignes max) en haut du CV résumant ton cursus, ta spécialité et tes dates de disponibilité.",
        "Utiliser l'orthographe britannique/australienne : organised, analysed, programme, centre, modelling (jamais le mélange US/UK).",
        "Format A4, 1 page recommandée pour un stage (2 pages tolérées en Australie si beaucoup d'expériences pertinentes), avec résultats chiffrés.",
        "En Australie, terminer par la mention sobre « References available upon request » (les prises de références sont très fréquentes).",
      ],
      frenchTraps: [
        "Garder une photo, son âge ou la mention « Permis B » (inutile sauf si conduite exigée ; écrire alors « Full Driver's Licence »).",
        "Oublier de préciser son droit au travail ou son statut visa (ex. « Working Holiday Visa Subclass 417 » pour l'Australie, ou « Eligible for UK Government Authorised Exchange / Youth Mobility »).",
        "Envoyer un CV truffé de sigles franco-français (ESC, PGE, IUT, Bac ES) sans explication compréhensible par un recruteur de Londres ou Sydney.",
      ],
      diplomaTips: [
        "Licence (Bac+3) → Bachelor's Degree (BA / BSc Hons) in [Subject] — préciser l'équivalence de mention (First-Class Honours ≈ >= 15/20, Upper Second 2:1 ≈ 13–14/20).",
        "Master / Grande École (Bac+5) → Master of Science (MSc) / Master in Management (MiM).",
        "BUT / BTS (Bac+2/3) → Higher National Diploma (HND) / Vocational Bachelor in [Field].",
        "Stages d'été australiens : utiliser les mots-clés locaux « Vacationer », « Vacation Student » ou « Summer Clerk » (droit/finance).",
      ],
      skeletonText: `FIRSTNAME LASTNAME
London, UK / Sydney, Australia (Relocating — [Visa Status / Working Holiday 417])
+33 6 XX XX XX XX | firstname.lastname@email.com | linkedin.com/in/yourprofile

PERSONAL PROFILE
Final-year Master in Management student specialising in [Supply Chain / Finance / Marketing], seeking a [4–6 month] internship from [Month Year]. Experienced in [skill 1] and [skill 2] with a track record of delivering measurable improvements in international environments.

EDUCATION
Name of School / University — City, France
Master in Management (MSc equivalent) | 2025 – 2027
• Key Modules: Strategic Management, Data Analytics, Corporate Finance, Operations
• Academic Standing: Upper Second-Class Honours equivalent (Top 15%)

EXPERIENCE
Company Name — City, Country
[Role Title] Intern | May 2026 – Aug 2026
• Analysed regional KPIs across X markets, supporting a 14% improvement in forecast accuracy.
• Organised weekly client reporting and automated dashboards in Excel & Power BI, saving 5 hours/week.
• Coordinated with stakeholders across Europe and APAC to deliver [project] on schedule.

Student Association / Part-Time Role — City, France
[Role Title] | Sept 2025 – Apr 2026
• Managed a team of X students and delivered [event / campaign] reaching XXX+ attendees.

SKILLS, LANGUAGES & INTERESTS
• Software & Tools: Excel, SQL, Power BI, Salesforce, Google Analytics
• Languages: French (Native), English (Fluent — C1 / IELTS X.X)
• Interests: [2–3 specific interests]

REFERENCES
Available upon request.`,
    },
    en: {
      chipLabel: "UK & Australia",
      title: "United Kingdom & Australia",
      badge: "COMMONWEALTH STANDARD",
      summary:
        "Close to the North American resume (no photo, no age), distinguished by a concise Personal Profile summary at the top, UK/AU spelling, and A4 layout.",
      mustHave: [
        "Lead with a tight 3-line Personal Profile summarising your degree, focus area, and internship availability dates.",
        "Use consistent British/Australian spelling: organised, analysed, programme, centre, modelling.",
        "Stick to A4 and 1 page for internships (up to 2 pages accepted in Australia for extensive experience), with clear quantified results.",
        "For Australia, close with “References available upon request” as reference checks are standard practice.",
      ],
      frenchTraps: [
        "Including a headshot, age, or untranslated French credentials like “Permis B” (use “Full Driver's Licence” only if required).",
        "Leaving visa / work rights vague — explicitly note “Working Holiday Visa (Subclass 417)” for Australia or UK sponsorship eligibility.",
        "Using unexplained French acronyms (PGE, CPGE, IUT, Bac+5) that London or Sydney recruiters won't recognise.",
      ],
      diplomaTips: [
        "Licence (3 yrs) → Bachelor's Degree (BA / BSc Hons) — note UK honours equivalent (2:1 / First-Class).",
        "Master / Grande École (5 yrs) → Master of Science (MSc) or Master in Management (MiM).",
        "BUT / BTS → Higher National Diploma (HND) / Vocational Bachelor in [Field].",
        "Australian summer internships: match local titles like “Vacationer”, “Vacation Student”, or “Summer Clerk”.",
      ],
      skeletonText: `FIRSTNAME LASTNAME
London, UK / Sydney, Australia (Relocating — [Visa Status / Working Holiday 417])
+33 6 XX XX XX XX | firstname.lastname@email.com | linkedin.com/in/yourprofile

PERSONAL PROFILE
Final-year Master in Management student specialising in [Supply Chain / Finance / Marketing], seeking a [4–6 month] internship from [Month Year]. Experienced in [skill 1] and [skill 2] with a track record of delivering measurable improvements in international environments.

EDUCATION
Name of School / University — City, France
Master in Management (MSc equivalent) | 2025 – 2027
• Key Modules: Strategic Management, Data Analytics, Corporate Finance, Operations
• Academic Standing: Upper Second-Class Honours equivalent (Top 15%)

EXPERIENCE
Company Name — City, Country
[Role Title] Intern | May 2026 – Aug 2026
• Analysed regional KPIs across X markets, supporting a 14% improvement in forecast accuracy.
• Organised weekly client reporting and automated dashboards in Excel & Power BI, saving 5 hours/week.
• Coordinated with stakeholders across Europe and APAC to deliver [project] on schedule.

Student Association / Part-Time Role — City, France
[Role Title] | Sept 2025 – Apr 2026
• Managed a team of X students and delivered [event / campaign] reaching XXX+ attendees.

SKILLS, LANGUAGES & INTERESTS
• Software & Tools: Excel, SQL, Power BI, Salesforce, Google Analytics
• Languages: French (Native), English (Fluent — C1 / IELTS X.X)
• Interests: [2–3 specific interests]

REFERENCES
Available upon request.`,
    },
  },
  {
    id: "jp",
    flags: ["jp"],
    templateUrl: "templates/CapStage_CV_Japon_Rirekisho.docx",
    templateAltUrl: "templates/CapStage_CV_US_Canada_ATS.docx",
    dualTrack: {
      isDual: true,
      local: {
        tag: {
          fr: "🏢 Entreprise locale / traditionnelle",
          en: "🏢 Local / Traditional Company",
        },
        companies: {
          fr: "Entreprises japonaises traditionnelles (Nikkei, PME locales)",
          en: "Traditional Japanese companies (Nikkei firms, local SMEs)",
        },
        formatName: {
          fr: "Rirekisho (履歴書)",
          en: "Rirekisho (履歴書)",
        },
        keyCue: {
          fr: "Photo formelle 30×40 mm, grille codifiée JIS, chronologie du plus ancien au plus récent.",
          en: "Formal 30×40 mm headshot, JIS grid, chronological order (oldest to newest).",
        },
        fileUrl: "templates/CapStage_CV_Japon_Rirekisho.docx",
        ctaLabel: {
          fr: "[⬇ CV local (Rirekisho .docx)]",
          en: "[⬇ Local CV (Rirekisho .docx)]",
        },
      },
      international: {
        tag: {
          fr: "🌍 Multinationale / Entreprise internationale",
          en: "🌍 Multinational / International Firm",
        },
        companies: {
          fr: "Filiales étrangères (Gaishikei), startups & tech (annonces en anglais)",
          en: "Foreign subsidiaries (Gaishikei), startups & global tech (English listings)",
        },
        standardName: {
          fr: "CV à l'américaine (US ATS, 1 page sans photo)",
          en: "US-Style Resume (ATS, 1 page, no photo)",
        },
        keyCue: {
          fr: "1 colonne sobre en anglais, zéro photo ni âge, résultats chiffrés.",
          en: "Clean 1-column English layout, no photo or age, quantified impact bullets.",
        },
        fileUrl: "templates/CapStage_CV_US_Canada_ATS.docx",
        ctaLabel: {
          fr: "[⬇ CV international (US ATS .docx)]",
          en: "[⬇ International CV (US ATS .docx)]",
        },
      },
    },
    specs: {
      photo: {
        status: "required",
        fr: "Obligatoire (Rirekisho) / Interdite (Tech US)",
        en: "Required (Rirekisho) / None (Global Tech)",
      },
      ageDob: {
        status: "required",
        fr: "Requis sur Rirekisho / Absent en version EN",
        en: "Required on Rirekisho / Omitted on EN",
      },
      length: {
        status: "strict",
        fr: "1–2 pages (grille JIS ou 1p Resume EN)",
        en: "1–2 pages (JIS grid or 1p EN Resume)",
      },
      atsStrictness: {
        status: "moderate",
        fr: "Faible (Rirekisho) / Haute (Gaishikei)",
        en: "Low (Rirekisho) / High (Global firms)",
      },
      coverLetter: {
        status: "optional",
        fr: "Motivation intégrée au Rirekisho (志望動機)",
        en: "Built into Rirekisho (Shibo Doki)",
      },
      language: {
        status: "info",
        fr: "Japonais (local) ou Anglais (Tech/Gaishikei)",
        en: "Japanese (local) or English (Tech/Global)",
      },
      localVariant: {
        status: "info",
        fr: "Rirekisho (履歴書) + Shokumukeirekisho",
        en: "Rirekisho (履歴書) vs Global Resume",
      },
    },
    fr: {
      chipLabel: "Japon",
      title: "Japon (Double standard)",
      badge: "RIREKISHO VS INTERNATIONAL",
      summary:
        "Deux mondes coexistent à Tokyo : les entreprises japonaises traditionnelles exigent le Rirekisho (履歴書) ultra-codifié, tandis que les startups tech et filiales étrangères (Gaishikei) attendent un Resume américain en anglais.",
      mustHave: [
        "Identifier le type d'entreprise : pour Mercari, Woven by Toyota, Rakuten, Google JP ou une startup internationale → Resume 1 page en anglais (format US). Pour une entreprise japonaise classique → Rirekisho normé JIS.",
        "Sur un Rirekisho : photo d'identité formelle (30×40 mm, costume sombre, fond uni), chronologie exacte Année/Mois dans l'ordre chronologique (du plus ancien au plus récent) avec mention d'entrée (入学) et de sortie (卒業).",
        "Remplir soigneusement les blocs « Motivation » (志望動機) et « Points forts / Self-PR » (自己PR) : ils remplacent la lettre de motivation.",
        "Indiquer clairement son niveau de japonais certifié (JLPT N1/N2/N3 ou Conversational) et son éligibilité visa (Working Holiday / Student / Cultural Activities).",
      ],
      frenchTraps: [
        "Envoyer un Rirekisho mal traduit avec Google Translate à une entreprise internationale anglophone (un Resume propre en anglais est bien mieux perçu).",
        "Sur un Rirekisho, inverser l'ordre des dates (anti-chronologique) ou laisser des trous inexpliqués entre deux diplômes/stages.",
        "Utiliser une photo souriante « lifestyle » sur un Rirekisho : au Japon, la photo de candidature (証明写真) répond à un code vestimentaire strict (costume sombre, posture droite).",
      ],
      diplomaTips: [
        "Toujours préciser le niveau exact : Licence → 学士 (Bachelor's Degree), Master → 修士 (Master's Degree), Doctorat → 博士 (PhD).",
        "En version Rirekisho, distinguer la ligne d'entrée (入学 — Enrolled) et la ligne de diplôme prévu (卒業見込み — Expected to graduate).",
        "Mentionner le score officiel de langue : JLPT (N1 à N5) pour le japonais et TOEIC (très connu au Japon, sur 990) ou TOEFL pour l'anglais.",
      ],
      skeletonText: `=== OPTION A : GLOBAL / TECH JAPAN (Mercari, Woven, Gaishikei) ===
FIRSTNAME LASTNAME
Tokyo / Remote — Eligible for Japan Working Holiday / Internship Visa
+33 6 XX XX XX XX | email@university.edu | linkedin.com/in/yourprofile | github.com/handle

EDUCATION
[University Name], France — Master's in [Field] (Expected Graduation: June 2027)
EXPERIENCE
[Company] — [Role] Intern (May 2026 – Aug 2026)
• [Action verb + quantified impact in English]
SKILLS & LANGUAGES
• Languages: French (Native), English (Fluent — TOEIC XXX), Japanese (JLPT N3 / Conversational)

------------------------------------------------------------------
=== OPTION B : RIREKISHO (履歴書 — Entreprises japonaises locales) ===
氏名 (Full Name) : LASTNAME FIRSTNAME (フリガナ / Katakana)
生年月日 (DOB)   : YYYY年 MM月 DD日 (満 XX歳)
現住所 (Address) : [City, Country / Japan address] | TEL / Email
[Photo formelle 30x40mm — costume sombre, fond bleu clair/blanc]

学歴・職歴 (Education & Work — Ordre chronologique : du plus ancien au plus récent)
2022年 09月 | [Université / École] 入学 (Enrolled in Bachelor's Program)
2025年 06月 | [Université / École] 卒業 (Graduated)
2025年 09月 | [École / Master] 修士課程 入学 (Enrolled in Master's Program)
2026年 05月 | [Entreprise] インターンシップ 参加 ([Role] Intern)
2027年 06月 | [École / Master] 卒業見込み (Expected Graduation)

免許・資格 (Certifications & Languages)
2025年 12月 | 日本語能力試験 (JLPT) N3 合格 / TOEIC 920点

志望動機・自己PR (Motivation & Self-PR — 4 à 6 lignes structurées)
[Pourquoi cette entreprise au Japon + 1 réalisation concrète + ce que tu peux apporter]`,
    },
    en: {
      chipLabel: "Japan",
      title: "Japan (Dual Standard)",
      badge: "RIREKISHO VS INTERNATIONAL",
      summary:
        "Two standards coexist in Tokyo: traditional Japanese firms require the codified Rirekisho (履歴書), while global tech firms and startups (Gaishikei) expect a US-style 1-page English resume.",
      mustHave: [
        "Match the employer type: for Mercari, Woven by Toyota, Rakuten, or global tech firms → 1-page US-style English resume. For traditional Japanese firms → JIS-standard Rirekisho.",
        "On a Rirekisho: formal ID photo (30×40 mm, dark suit), strict chronological Year/Month order (oldest to newest) marking both entry (入学) and graduation (卒業).",
        "Carefully complete the Motivation (志望動機) and Self-PR (自己PR) boxes — they replace a separate cover letter.",
        "Clearly list certified Japanese level (JLPT N1–N5) and visa track (Working Holiday / Designated Activities / Student).",
      ],
      frenchTraps: [
        "Sending a machine-translated Rirekisho to an English-speaking tech company instead of a sharp English resume.",
        "Using reverse-chronological order on a Rirekisho or leaving unexplained timeline gaps.",
        "Using a casual photo on a Rirekisho: Japanese application photos follow strict formal dress rules.",
      ],
      diplomaTips: [
        "Map degrees clearly: Licence → 学士 (Bachelor's), Master → 修士 (Master's), PhD → 博士.",
        "On a Rirekisho, write separate rows for enrollment (入学) and expected graduation (卒業見込み).",
        "Highlight TOEIC (widely recognised in Japan, out of 990) alongside JLPT levels.",
      ],
      skeletonText: `=== OPTION A: GLOBAL / TECH JAPAN (Mercari, Woven, Gaishikei) ===
FIRSTNAME LASTNAME
Tokyo / Open to Relocation — Eligible for Japan Working Holiday / Internship Visa
+33 6 XX XX XX XX | email@university.edu | linkedin.com/in/yourprofile | github.com/handle

EDUCATION
[University Name], France — Master's in [Field] (Expected Graduation: June 2027)
EXPERIENCE
[Company] — [Role] Intern (May 2026 – Aug 2026)
• [Action verb + quantified impact]
SKILLS & LANGUAGES
• Languages: French (Native), English (Fluent — TOEIC XXX), Japanese (JLPT N3 / Conversational)

------------------------------------------------------------------
=== OPTION B: RIREKISHO (履歴書 — Traditional Japanese Companies) ===
氏名 (Full Name) : LASTNAME FIRSTNAME (Katakana)
生年月日 (DOB)   : YYYY年 MM月 DD日 (Age XX)
現住所 (Address) : [Address] | TEL / Email
[Formal 30x40mm ID Photo — dark suit, plain background]

学歴・職歴 (Education & Work — Oldest to Newest)
2022年 09月 | [University] 入学 (Enrolled in Bachelor's Program)
2025年 06月 | [University] 卒業 (Graduated)
2025年 09月 | [School] 修士課程 入学 (Enrolled in Master's Program)
2026年 05月 | [Company] インターンシップ 参加 ([Role] Intern)
2027年 06月 | [School] 卒業見込み (Expected Graduation)

免許・資格 (Certifications)
2025年 12月 | JLPT N3 / TOEIC 920

志望動機・自己PR (Motivation & Self-PR)
[Why this company in Japan + 1 quantified achievement + how you add value]`,
    },
  },
  {
    id: "kr",
    flags: ["kr"],
    templateUrl: "templates/CapStage_CV_Coree_Iryeokseo.docx",
    templateAltUrl: "templates/CapStage_CV_US_Canada_ATS.docx",
    dualTrack: {
      isDual: true,
      local: {
        tag: {
          fr: "🏢 Entreprise locale / traditionnelle",
          en: "🏢 Local / Traditional Company",
        },
        companies: {
          fr: "Groupes locaux (Chaebols, PME coréennes)",
          en: "Local conglomerates (Chaebols, Korean SMEs)",
        },
        formatName: {
          fr: "Iryeokseo (이력서)",
          en: "Iryeokseo (이력서)",
        },
        keyCue: {
          fr: "Photo sobre 3.5×4.5 cm, structure tabulaire locale, dates AAAA.MM et scores TOPIK/TOEIC.",
          en: "Formal 3.5×4.5 cm headshot, local table format, YYYY.MM dates, TOPIK/TOEIC scores.",
        },
        fileUrl: "templates/CapStage_CV_Coree_Iryeokseo.docx",
        ctaLabel: {
          fr: "[⬇ CV local (Iryeokseo .docx)]",
          en: "[⬇ Local CV (Iryeokseo .docx)]",
        },
      },
      international: {
        tag: {
          fr: "🌍 Multinationale / Entreprise internationale",
          en: "🌍 Multinational / International Firm",
        },
        companies: {
          fr: "Multinationales & tech globales (ex. offres Greenhouse / Lever à Séoul & Pangyo)",
          en: "Multinationals & global tech (e.g. Greenhouse / Lever roles in Seoul & Pangyo)",
        },
        standardName: {
          fr: "CV à l'américaine (US ATS, 1 page sans photo)",
          en: "US-Style Resume (ATS, 1 page, no photo)",
        },
        keyCue: {
          fr: "1 page en anglais sans photo, orienté projets concrets, métriques et liens GitHub/Portfolio.",
          en: "1-page photo-free English resume focused on projects, metrics, and GitHub/Portfolio links.",
        },
        fileUrl: "templates/CapStage_CV_US_Canada_ATS.docx",
        ctaLabel: {
          fr: "[⬇ CV international (US ATS .docx)]",
          en: "[⬇ International CV (US ATS .docx)]",
        },
      },
    },
    specs: {
      photo: {
        status: "optional",
        fr: "Requise (Iryeokseo) / Sans photo (Tech EN)",
        en: "Required (Iryeokseo) / None (Global Tech)",
      },
      ageDob: {
        status: "optional",
        fr: "Sur Iryeokseo local / Absent en Tech EN",
        en: "On local Iryeokseo / Omitted on EN",
      },
      length: {
        status: "strict",
        fr: "1 page (Tech EN) / 1–2 pages (Iryeokseo)",
        en: "1 page (Global Tech) / 1–2p (Iryeokseo)",
      },
      atsStrictness: {
        status: "moderate",
        fr: "Élevée (Greenhouse/Lever) / Faible (local)",
        en: "High (Greenhouse/Lever) / Low (local)",
      },
      coverLetter: {
        status: "optional",
        fr: "Jasoseo (자소서) en local / Optionnelle en EN",
        en: "Jasoseo (자소서) locally / Optional in EN",
      },
      language: {
        status: "info",
        fr: "Anglais (Startups/Tech) ou Coréen (Chaebols)",
        en: "English (Tech/Startups) or Korean (Local)",
      },
      localVariant: {
        status: "info",
        fr: "Iryeokseo (이력서) vs Global Tech Resume",
        en: "Iryeokseo (이력서) vs Global Tech Resume",
      },
    },
    fr: {
      chipLabel: "Corée du Sud",
      title: "Corée du Sud (Double standard)",
      badge: "IRYEOKSEO VS GLOBAL TECH",
      summary:
        "À Séoul et Pangyo, l'écosystème tech (Coupang, Moloco, Krafton, Sendbird, Karrot) recrute sur un Resume 1 page style US en anglais, tandis que les groupes coréens traditionnels utilisent l'Iryeokseo (이력서).",
      mustHave: [
        "Pour les licornes et startups tech de Séoul (offres publiées sur Greenhouse/Lever) : utiliser un Resume 1 page en anglais sans photo, orienté projets, résultats chiffrés et lien GitHub/Portfolio.",
        "Pour les entreprises coréennes traditionnelles : format tableau structuré Iryeokseo (이력서) avec photo pro sobre (3.5×4.5 cm) et dates précises AAAA.MM.",
        "Mettre en avant les certifications officielles de langue (TOPIK pour le coréen, TOEIC/OPIc/IELTS pour l'anglais) et son statut visa (D-2, D-10, H-1 PVT).",
        "Pour un profil tech/design/produit, placer un lien cliquable vers Portfolio, Notion ou GitHub dès l'en-tête (très consulté par les recruteurs coréens).",
      ],
      frenchTraps: [
        "Confondre le format des grands conglomérats (Chaebols) avec celui des scale-ups de Gangnam/Pangyo qui utilisent des ATS américains.",
        "Ne pas mentionner son visa ou sa date d'arrivée possible en Corée : les entreprises veulent savoir si tu es déjà sur place ou éligible au PVT (H-1) / visa stage.",
        "Sous-estimer l'importance des projets personnels / portfolio : en Corée, montrer des livrables concrets (apps, études de cas, dashboards) fait souvent la différence.",
      ],
      diplomaTips: [
        "Licence (Bac+3) → Bachelor's Degree (학사) in [Field] — mentionner la moyenne ou le classement si pertinent.",
        "Master / Grande École (Bac+5) → Master's Degree (석사) — si ton école a un partenariat avec KAIST, SNU, Yonsei ou Korea University, mets-le bien en avant.",
        "Scores valorisés en Corée : TOPIK (niveaux 1 à 6), TOEIC et OPIc (très reconnus par les RH locaux).",
      ],
      skeletonText: `=== OPTION A : GLOBAL TECH KOREA (Coupang, Moloco, Krafton, Karrot) ===
FIRSTNAME LASTNAME
Seoul, South Korea (or Relocating — Eligible for H-1 Working Holiday / Internship Visa)
+33 6 XX XX XX XX | email@university.edu | linkedin.com/in/yourprofile | portfolio / github

EDUCATION
[University / Grande École], France — Master's in [Field] (Expected: June 2027)
• Exchange / Coursework: [Relevant modules or Korean partner university]

EXPERIENCE
[Company Name] — [Role] Intern (2026.05 – 2026.08)
• Delivered [feature / analysis / campaign] driving +XX% [metric].
• Partnered with international Product/Ops/Engineering teams across X time zones.

KEY PROJECTS & PORTFOLIO
[Project Title] — [Link]
• Built [deliverable] using [Stack / Tools]; achieved [quantified outcome].

SKILLS & LANGUAGES
• Tools: [Python, SQL, Figma, Excel, GA4...]
• Languages: French (Native), English (Fluent — TOEIC XXX), Korean (TOPIK Level X / Beginner)

------------------------------------------------------------------
=== OPTION B : IRYEOKSEO (이력서 — Format coréen structuré) ===
성명 (Name) : LASTNAME FIRSTNAME | 생년월일 (DOB) : YYYY.MM.DD | [Photo 3.5x4.5cm]
연락처 (Contact) : +82 / +33 ... | Email | 비자 상태 (Visa) : H-1 / D-2 / Internship

학력사항 (Education)
2025.09 ~ 2027.06 | [University] [Major] 석사 (Master's — 재학/졸업예정)
2022.09 ~ 2025.06 | [University] [Major] 학사 (Bachelor's — 졸업)

경력 및 인턴십 (Experience)
2026.05 ~ 2026.08 | [Company] | [Role] 인턴 (Intern) — [1-line key achievement]

어학 및 자격증 (Languages & Certifications)
• English: Fluent (TOEIC XXX) | Korean: TOPIK Level X | French: Native`,
    },
    en: {
      chipLabel: "South Korea",
      title: "South Korea (Dual Standard)",
      badge: "IRYEOKSEO VS GLOBAL TECH",
      summary:
        "In Seoul and Pangyo, global tech firms (Coupang, Moloco, Krafton, Sendbird, Karrot) hire via 1-page US-style English resumes, whereas traditional Korean companies expect the structured Iryeokseo (이력서).",
      mustHave: [
        "For Seoul/Pangyo tech scale-ups (Greenhouse/Lever boards): send a 1-page photo-free English resume focused on projects, metrics, and GitHub/Portfolio links.",
        "For traditional Korean firms: use a structured Iryeokseo (이력서) table with a formal headshot (3.5×4.5 cm) and YYYY.MM dates.",
        "Include recognised test scores (TOPIK for Korean, TOEIC/OPIc/IELTS for English) and visa eligibility (H-1 Working Holiday, D-2, D-10).",
        "Add a clickable Portfolio, Notion, or GitHub link in the header — Korean hiring managers inspect tangible work closely.",
      ],
      frenchTraps: [
        "Applying to modern Pangyo/Gangnam tech companies with a rigid Chaebol table instead of an ATS-friendly English resume.",
        "Omitting visa status or relocation timing — recruiters want clarity on H-1 Working Holiday or internship visa readiness.",
        "Skipping personal projects or case studies: demonstrating real deliverables weighs heavily in Korean hiring.",
      ],
      diplomaTips: [
        "Licence (3 yrs) → Bachelor's Degree (학사) in [Field].",
        "Master / Grande École (5 yrs) → Master's Degree (석사) — highlight any exchange with SNU, KAIST, Yonsei, or Korea University.",
        "Locally recognised benchmarks: TOPIK (1–6), TOEIC, and OPIc.",
      ],
      skeletonText: `=== OPTION A: GLOBAL TECH KOREA (Coupang, Moloco, Krafton, Karrot) ===
FIRSTNAME LASTNAME
Seoul, South Korea (or Relocating — Eligible for H-1 Working Holiday / Internship Visa)
+33 6 XX XX XX XX | email@university.edu | linkedin.com/in/yourprofile | portfolio / github

EDUCATION
[University / Business School], France — Master's in [Field] (Expected: June 2027)
• Exchange / Coursework: [Relevant modules or Korean partner university]

EXPERIENCE
[Company Name] — [Role] Intern (2026.05 – 2026.08)
• Delivered [feature / analysis / campaign] driving +XX% [metric].
• Partnered with international Product/Ops/Engineering teams across X time zones.

KEY PROJECTS & PORTFOLIO
[Project Title] — [Link]
• Built [deliverable] using [Stack / Tools]; achieved [quantified outcome].

SKILLS & LANGUAGES
• Tools: [Python, SQL, Figma, Excel, GA4...]
• Languages: French (Native), English (Fluent — TOEIC XXX), Korean (TOPIK Level X / Beginner)

------------------------------------------------------------------
=== OPTION B: IRYEOKSEO (이력서 — Traditional Korean Format) ===
성명 (Name) : LASTNAME FIRSTNAME | 생년월일 (DOB) : YYYY.MM.DD | [Photo 3.5x4.5cm]
연락처 (Contact) : +82 / +33 ... | Email | 비자 상태 (Visa) : H-1 / D-2 / Internship

학력사항 (Education)
2025.09 ~ 2027.06 | [University] [Major] 석사 (Master's — Expected)
2022.09 ~ 2025.06 | [University] [Major] 학사 (Bachelor's — Graduated)

경력 및 인턴십 (Experience)
2026.05 ~ 2026.08 | [Company] | [Role] 인턴 (Intern) — [1-line key achievement]

어학 및 자격증 (Languages & Certifications)
• English: Fluent (TOEIC XXX) | Korean: TOPIK Level X | French: Native`,
    },
  },
  {
    id: "dach",
    flags: ["de", "ch"],
    templateUrl: "templates/CapStage_CV_DACH_Lebenslauf.docx",
    templateAltUrl: "templates/CapStage_CV_UK_Australia.docx",
    dualTrack: {
      isDual: true,
      local: {
        tag: {
          fr: "🏢 Entreprise locale / traditionnelle",
          en: "🏢 Local / Traditional Company",
        },
        companies: {
          fr: "Entreprises germanophones (Mittelstand, groupes industriels & banques locales)",
          en: "German-speaking firms (Mittelstand, local corporates & banks)",
        },
        formatName: {
          fr: "Lebenslauf traditionnel",
          en: "Traditional Lebenslauf",
        },
        keyCue: {
          fr: "Dates strictes MM/AAAA sans trou, photo pro courante, mention Pflichtpraktikum et niveaux CECRL.",
          en: "Strict gap-free MM/YYYY dates, traditional pro headshot, Pflichtpraktikum note & CEFR levels.",
        },
        fileUrl: "templates/CapStage_CV_DACH_Lebenslauf.docx",
        ctaLabel: {
          fr: "[⬇ CV local (Lebenslauf .docx)]",
          en: "[⬇ Local CV (Lebenslauf .docx)]",
        },
      },
      international: {
        tag: {
          fr: "🌍 Multinationale / Entreprise internationale",
          en: "🌍 Multinational / International Firm",
        },
        companies: {
          fr: "Startups tech & multinationales anglophones (Berlin, Munich, Zurich)",
          en: "English-speaking tech startups & multinationals (Berlin, Munich, Zurich)",
        },
        standardName: {
          fr: "CV européen / anglo-saxon (A4, sans photo, orienté résultats)",
          en: "European / Anglo-Saxon CV (A4, photo-free, results-driven)",
        },
        keyCue: {
          fr: "Format A4 épuré 1 colonne sans photo ni date de naissance, puces orientées impact chiffré.",
          en: "Clean 1-column A4 layout with no photo or DOB, focused on quantified achievements.",
        },
        fileUrl: "templates/CapStage_CV_UK_Australia.docx",
        ctaLabel: {
          fr: "[⬇ CV international (UK/EU A4 .docx)]",
          en: "[⬇ International CV (UK/EU A4 .docx)]",
        },
      },
    },
    specs: {
      photo: {
        status: "optional",
        fr: "Traditionnelle (pro) mais non obligatoire",
        en: "Traditional (pro) though optional",
      },
      ageDob: {
        status: "optional",
        fr: "Fréquent (date + lieu) mais facultatif",
        en: "Common (DOB) though optional",
      },
      length: {
        status: "moderate",
        fr: "1 à 2 pages (chronologie sans trou)",
        en: "1–2 pages (gap-free timeline)",
      },
      atsStrictness: {
        status: "moderate",
        fr: "Modérée (structure tabulaire propre)",
        en: "Moderate (clean tabular timeline)",
      },
      coverLetter: {
        status: "required",
        fr: "Très attendue (Anschreiben + relevés)",
        en: "Strongly expected (Anschreiben + transcripts)",
      },
      language: {
        status: "info",
        fr: "Allemand (local) ou Anglais (Tech/Intl)",
        en: "German (local) or English (Intl/Tech)",
      },
      localVariant: {
        status: "info",
        fr: "Lebenslauf DACH (dates MM/AAAA)",
        en: "DACH Lebenslauf (MM/YYYY timeline)",
      },
    },
    fr: {
      chipLabel: "Allemagne & Suisse",
      title: "Allemagne & Suisse (DACH)",
      badge: "LEBENSLAUF / DACH",
      summary:
        "Le Lebenslauf privilégie la rigueur, la précision factuelle et une chronologie exacte au mois près (MM/AAAA), souvent accompagné de tes relevés de notes et certificats de stage.",
      mustHave: [
        "Dates systématiques au format MM/AAAA – MM/AAAA alignées dans la colonne de gauche, sans trou inexpliqué (lückenloser Lebenslauf).",
        "Photo professionnelle (Bewerbungsfoto) placée en haut à droite si tu postules en entreprise classique allemande ou suisse (facultative dans les startups anglophones de Berlin/Zurich).",
        "En Allemagne, préciser s'il s'agit d'un stage obligatoire (Pflichtpraktikum, conventionné par ton école) ou volontaire (Freiwilliges Praktikum) : c'est décisif pour les RH (règles du salaire minimum MiLoG).",
        "Joindre tes justificatifs en PDF si demandés : relevé de notes (Notenübersicht), attestation de scolarité (Immatrikulationsbescheinigung) et anciens certificats de travail (Arbeitszeugnisse).",
      ],
      frenchTraps: [
        "Mettre uniquement des années (« 2024 – 2025 ») au lieu des mois précis (09/2024 – 06/2025) : les recruteurs DACH vérifient la continuité mois par mois.",
        "Oublier de mentionner « Pflichtpraktikum » (stage obligatoire avec convention française) en Allemagne : beaucoup d'entreprises allemandes n'embauchent des stagiaires de 6 mois que si le stage est obligatoire.",
        "Négliger la lettre de motivation (Anschreiben) ou les pièces jointes : en Allemagne et en Suisse, un dossier complet (Bewerbungsmappe) est un marqueur de sérieux.",
      ],
      diplomaTips: [
        "Licence (Bac+3) → Bachelor of Science / Arts (B.Sc. / B.A.) — mentionner la note finale et le classement.",
        "Master / Grande École (Bac+5) → Master of Science (M.Sc.) / Master in Management (MiM).",
        "Stage conventionné obligatoire → « Pflichtpraktikum (Mandatory Internship — French University Agreement) ».",
        "Langues : indiquer systématiquement les niveaux du cadre européen CECRL (A1 à C2, ex. « Deutsch: B2 », « Englisch: C1 »).",
      ],
      skeletonText: `LEBENSLAUF / CURRICULUM VITAE

FIRSTNAME LASTNAME                                        [Photo pro optionnelle]
City, Country | +33 6 XX XX XX XX | email@university.edu
LinkedIn: linkedin.com/in/yourprofile | Availability: MM/YYYY – MM/YYYY (Pflichtpraktikum / Mandatory Internship)

BERUFSERFAHRUNG / PRACTICAL EXPERIENCE
05/2026 – 08/2026   [Role Title] Intern (Praktikum) — Company Name, City, Country
                    • [Résultat concret & factuel, chiffré]
                    • [Outils / méthodologie utilisés]
                    • [Collaboration transversale ou internationale]

09/2025 – 04/2026   [Role Title] — Student Association / Company, City, France
                    • [Responsabilité clé et résultat mesurable]

AUSBILDUNG / EDUCATION
09/2025 – 06/2027   Master in Management / M.Sc. in [Field] (Expected)
                    [Name of School / University], City, France
                    • Schwerpunkte / Majors: [Major 1], [Major 2]
                    • Durchschnittsnote / Standing: Top 15%

09/2022 – 06/2025   Bachelor / Licence in [Field]
                    [Name of University], City, France

KENNTNISSE & SPRACHEN / SKILLS & LANGUAGES
IT-Kenntnisse       Excel (VBA), SQL, Python, SAP, Power BI
Sprachen            Französisch (Muttersprache / Native)
                    Englisch (Verhandlungssicher — C1)
                    Deutsch (Gute Kenntnisse — B2)

INTERESSEN / INTERESTS
[2–3 centres d'intérêt précis]

City, Date — Firstname Lastname`,
    },
    en: {
      chipLabel: "Germany & Switzerland",
      title: "Germany & Switzerland (DACH)",
      badge: "LEBENSLAUF / DACH",
      summary:
        "The DACH Lebenslauf prioritises precision, factual clarity, and a gap-free MM/YYYY timeline — often paired with transcripts and reference letters.",
      mustHave: [
        "Format every entry with exact MM/YYYY – MM/YYYY dates in the left column with zero unexplained gaps (lückenloser Lebenslauf).",
        "Professional headshot (Bewerbungsfoto) top-right is still traditional for German/Swiss corporates (optional for international Berlin/Zurich tech startups).",
        "In Germany, clearly state whether your internship is mandatory (Pflichtpraktikum, backed by your university agreement) or voluntary (Freiwilliges Praktikum) — this matters for German labour rules.",
        "Prepare supporting PDFs when requested: transcripts (Notenübersicht), enrollment certificate (Immatrikulationsbescheinigung), and prior internship certificates (Arbeitszeugnisse).",
      ],
      frenchTraps: [
        "Using years only (“2024 – 2025”) instead of exact months (09/2024 – 06/2025): DACH recruiters verify month-by-month continuity.",
        "Forgetting to specify “Pflichtpraktikum” (mandatory internship): many German companies require mandatory status for 6-month internships.",
        "Skipping the cover letter (Anschreiben) or transcripts when a full application packet (Bewerbungsmappe) is requested.",
      ],
      diplomaTips: [
        "Licence (3 yrs) → Bachelor of Science / Arts (B.Sc. / B.A.).",
        "Master / Grande École (5 yrs) → Master of Science (M.Sc.) / Master in Management (MiM).",
        "French tripartite internship agreement → “Pflichtpraktikum (Mandatory Internship — University Agreement)”.",
        "Always use CEFR language levels (A1–C2, e.g., “German: B2”, “English: C1”).",
      ],
      skeletonText: `LEBENSLAUF / CURRICULUM VITAE

FIRSTNAME LASTNAME                                        [Optional Pro Photo]
City, Country | +33 6 XX XX XX XX | email@university.edu
LinkedIn: linkedin.com/in/yourprofile | Availability: MM/YYYY – MM/YYYY (Pflichtpraktikum / Mandatory Internship)

PRACTICAL EXPERIENCE
05/2026 – 08/2026   [Role Title] Intern — Company Name, City, Country
                    • [Concrete, quantified achievement]
                    • [Tools / methods used]
                    • [Cross-functional or international scope]

09/2025 – 04/2026   [Role Title] — Student Organisation / Company, City, France
                    • [Key responsibility and measurable outcome]

EDUCATION
09/2025 – 06/2027   Master in Management / M.Sc. in [Field] (Expected)
                    [Name of School / University], City, France
                    • Majors: [Major 1], [Major 2]
                    • Standing: Top 15%

09/2022 – 06/2025   Bachelor in [Field]
                    [Name of University], City, France

SKILLS & LANGUAGES
Technical Skills    Excel (VBA), SQL, Python, SAP, Power BI
Languages           French (Native)
                    English (Fluent — C1)
                    German (Working Proficiency — B2)

INTERESTS
[2–3 specific interests]

City, Date — Firstname Lastname`,
    },
  },
  {
    id: "sea",
    chipIcon: "🌏",
    flags: ["th", "my", "vn", "id"],
    defaultSubModel: "th",
    fr: {
      chipLabel: "Asie du Sud-Est",
      title: "Asie du Sud-Est",
      badge: "4 PAYS ASEAN",
    },
    en: {
      chipLabel: "Southeast Asia",
      title: "Southeast Asia",
      badge: "4 ASEAN COUNTRIES",
    },
    subModels: {
      th: {
        id: "th",
        flags: ["th"],
        templateUrl: "templates/CapStage_CV_Thailande.docx",
        templateAltUrl: "templates/CapStage_CV_US_Canada_ATS.docx",
        templateAltLabelKey: "downloadAltSeaDocxBtn",
        dualTrack: {
          isDual: true,
          local: {
            tag: {
              fr: "🏢 Entreprise locale / traditionnelle",
              en: "🏢 Local / Traditional Company",
            },
            companies: {
              fr: "Entreprises thaïlandaises, groupes asiatiques & hôtellerie locale",
              en: "Thai companies, regional Asian groups & local hospitality",
            },
            formatName: {
              fr: "Resume local thaïlandais",
              en: "Local Thai Resume",
            },
            keyCue: {
              fr: "Photo formelle 3.5×4.5 cm, score TOEIC mis en avant et 2 références nominatives en bas.",
              en: "Formal 3.5×4.5 cm headshot, highlighted TOEIC score, and 2 named references at the bottom.",
            },
            fileUrl: "templates/CapStage_CV_Thailande.docx",
            ctaLabel: {
              fr: "[⬇ CV local (Thaïlande .docx)]",
              en: "[⬇ Local CV (Thailand .docx)]",
            },
          },
          international: {
            tag: {
              fr: "🌍 Multinationale / Entreprise internationale",
              en: "🌍 Multinational / International Firm",
            },
            companies: {
              fr: "Multinationales US/UE & tech à Bangkok (annonces en anglais)",
              en: "US/EU multinationals & tech firms in Bangkok (English listings)",
            },
            standardName: {
              fr: "CV à l'américaine ou à l'anglaise (ATS sans photo)",
              en: "US or UK-Style Resume (photo-free ATS)",
            },
            keyCue: {
              fr: "1 page 1 colonne 100 % ATS sans photo, centrée sur tes résultats chiffrés.",
              en: "1-page single-column photo-free ATS resume centered on quantified outcomes.",
            },
            fileUrl: "templates/CapStage_CV_US_Canada_ATS.docx",
            ctaLabel: {
              fr: "[⬇ CV international (US ATS .docx)]",
              en: "[⬇ International CV (US ATS .docx)]",
            },
          },
        },
        specs: {
          photo: {
            status: "required",
            fr: "Fréquente (formelle) / Optionnelle en MNC",
            en: "Common (formal) / Optional in MNCs",
          },
          ageDob: {
            status: "optional",
            fr: "Nationalité + Visa utiles (pas d'état civil)",
            en: "Nationality + Visa helpful (no marital status)",
          },
          length: {
            status: "moderate",
            fr: "1 page (2 max)",
            en: "1 page (2 max)",
          },
          atsStrictness: {
            status: "moderate",
            fr: "Modérée (MNCs & groupes régionaux)",
            en: "Moderate (MNCs & regional groups)",
          },
          coverLetter: {
            status: "optional",
            fr: "Courte dans l'email de candidature",
            en: "Short note in email body",
          },
          language: {
            status: "info",
            fr: "Anglais (score TOEIC très valorisé)",
            en: "English (TOEIC score highly valued)",
          },
          localVariant: {
            status: "info",
            fr: "CV Thaïlande : photo formelle + 2 références nominatives",
            en: "Thailand CV: formal photo + 2 named references",
          },
        },
        fr: {
          tabLabel: "Thaïlande",
          title: "Thaïlande (Bangkok & MNCs)",
          badge: "STANDARD THAÏLANDE",
          summary:
            "En Thaïlande, les recruteurs locaux et groupes régionaux apprécient une photo formelle soignée, un score TOEIC explicite et 2 références nominatives en bas de page.",
          mustHave: [
            "Inclure 2 références nominatives complètes en bas du CV (Nom, Poste, Entreprise/Université, Email/Téléphone) — très courant en Thaïlande.",
            "Mettre en évidence ton score TOEIC sur 990 (la référence absolue en Thaïlande) ou IELTS, ainsi que ton équivalent GPA sur 4.00.",
            "Photo professionnelle formelle (3.5×4.5 cm) en haut à droite pour les entreprises locales/hôtellerie/groupes asiatiques (facultative en startup ou MNC occidentale).",
            "Mentionner clairement la nationalité, les dates exactes, le statut visa (Non-Immigrant ED / University Internship Agreement) et éventuellement ton LINE ID (très utilisé par les RH locaux).",
          ],
          frenchTraps: [
            "Copier un modèle thaïlandais local en ajoutant statut marital, religion ou service militaire : en tant qu'étudiant étranger, ces champs sont totalement inutiles et datés.",
            "Oublier de mentionner le TOEIC ou mettre simplement « Anglais courant » sans score officiel.",
            "Ne pas prévenir les 2 personnes citées en références avant d'envoyer sa candidature.",
          ],
          diplomaTips: [
            "Licence (Bac+3) → Bachelor's Degree (B.S. / B.A.) + équivalent GPA sur 4.00 si solide.",
            "Master / Grande École (Bac+5) → Master of Science (M.Sc.) / Master in Management (MiM).",
            "Convention française → « Official French University Internship Agreement » (utile pour le visa Non-Immigrant ED).",
          ],
          skeletonText: `FIRSTNAME LASTNAME
Bangkok, Thailand (Relocating from France) | email@university.edu | +33 6 XX XX XX XX
linkedin.com/in/yourprofile | LINE ID: [your_line_id — optional]
Nationality: French | Availability: [May 2026 – Aug 2026] | Visa: Non-Immigrant ED / University Internship Agreement
[Formal Photo 3.5x4.5cm top-right — optional for Western MNCs]

EDUCATION
[Grande École / University] — City, France | Sept 2025 – June 2027
Master of Science (M.Sc.) / Master in Management — GPA equiv.: [3.70/4.00]
• English Proficiency: TOEIC [935/990] / IELTS [7.5]

EXPERIENCE
[Company Name] — City, Country | May 2026 – Aug 2026
[Role Title] Intern
• Analysed regional KPIs across X accounts (+14% efficiency).
• Built weekly Excel & Power BI dashboards (-35% manual reporting time).

SKILLS & LANGUAGES
• Technical: Excel (VBA), Power BI, SQL, Python, Salesforce
• Languages: French (Native), English (Fluent — TOEIC 935/990), Thai (Basic — optional)

REFERENCES
1. [Full Name] — [Manager Title], [Company] | [manager@company.com] | [+33 X XX XX XX XX]
2. [Full Name] — [Academic Advisor], [University] | [advisor@university.edu] | [+33 X XX XX XX XX]`,
        },
        en: {
          tabLabel: "Thailand",
          title: "Thailand (Bangkok & MNCs)",
          badge: "THAILAND STANDARD",
          summary:
            "In Thailand, local firms and regional hubs expect a formal headshot, a clear TOEIC score, and 2 named references at the bottom of the CV.",
          mustHave: [
            "Include 2 named references at the bottom (Name, Title, Company/University, Email/Phone) — standard practice in Thailand.",
            "Highlight your TOEIC score (out of 990, the local benchmark) or IELTS alongside your GPA equivalent on a 4.00 scale.",
            "Add a formal headshot (3.5×4.5 cm) top-right for local firms and regional groups (optional for Western MNCs/tech).",
            "State nationality, exact dates, visa track (Non-Immigrant ED / University Internship Agreement), and optionally your LINE ID for local HR.",
          ],
          frenchTraps: [
            "Copying local Thai templates that include marital status, religion, or military status — unnecessary for international interns.",
            "Writing “Fluent English” without a TOEIC or IELTS score.",
            "Listing references without notifying them in advance.",
          ],
          diplomaTips: [
            "Licence (3 yrs) → Bachelor's Degree (B.S. / B.A.) with GPA equivalent out of 4.00.",
            "Master / Grande École (5 yrs) → Master of Science (M.Sc.) or Master in Management (MiM).",
            "French internship agreement → “Official French University Internship Agreement” (helpful for Non-Immigrant ED visa).",
          ],
          skeletonText: `FIRSTNAME LASTNAME
Bangkok, Thailand (Relocating from France) | email@university.edu | +33 6 XX XX XX XX
linkedin.com/in/yourprofile | LINE ID: [your_line_id — optional]
Nationality: French | Availability: [May 2026 – Aug 2026] | Visa: Non-Immigrant ED / University Internship Agreement
[Formal Photo 3.5x4.5cm top-right — optional for Western MNCs]

EDUCATION
[University / Business School] — City, France | Sept 2025 – June 2027
Master of Science (M.Sc.) / Master in Management — GPA equiv.: [3.70/4.00]
• English Proficiency: TOEIC [935/990] / IELTS [7.5]

EXPERIENCE
[Company Name] — City, Country | May 2026 – Aug 2026
[Role Title] Intern
• Analysed regional KPIs across X accounts (+14% efficiency).
• Built weekly Excel & Power BI dashboards (-35% manual reporting time).

SKILLS & LANGUAGES
• Technical: Excel (VBA), Power BI, SQL, Python, Salesforce
• Languages: French (Native), English (Fluent — TOEIC 935/990), Thai (Basic — optional)

REFERENCES
1. [Full Name] — [Manager Title], [Company] | [manager@company.com] | [+33 X XX XX XX XX]
2. [Full Name] — [Academic Advisor], [University] | [advisor@university.edu] | [+33 X XX XX XX XX]`,
        },
      },
      my: {
        id: "my",
        flags: ["my"],
        templateUrl: "templates/CapStage_CV_Malaisie.docx",
        templateAltUrl: "templates/CapStage_CV_UK_Australia.docx",
        templateAltLabelKey: "downloadAltSeaDocxBtn",
        dualTrack: {
          isDual: true,
          local: {
            tag: {
              fr: "🏢 Entreprise locale / traditionnelle",
              en: "🏢 Local / Traditional Company",
            },
            companies: {
              fr: "Entreprises malaisiennes & portails locaux (JobStreet, PME régionales)",
              en: "Malaysian companies & local portals (JobStreet, regional SMEs)",
            },
            formatName: {
              fr: "CV local style Commonwealth",
              en: "Local Commonwealth-Style CV",
            },
            keyCue: {
              fr: "Disponibilité / préavis, CGPA équivalent sur 4.00 et salaire attendu uniquement si demandé.",
              en: "Availability / notice period, CGPA out of 4.00, and expected salary only if requested.",
            },
            fileUrl: "templates/CapStage_CV_Malaisie.docx",
            ctaLabel: {
              fr: "[⬇ CV local (Malaisie .docx)]",
              en: "[⬇ Local CV (Malaysia .docx)]",
            },
          },
          international: {
            tag: {
              fr: "🌍 Multinationale / Entreprise internationale",
              en: "🌍 Multinational / International Firm",
            },
            companies: {
              fr: "Multinationales & Big Tech à Kuala Lumpur / Penang",
              en: "Multinationals & Big Tech hubs in Kuala Lumpur / Penang",
            },
            standardName: {
              fr: "CV à l'anglaise / Commonwealth (A4 strict sans infos perso)",
              en: "UK / Commonwealth CV (strict A4, no personal details)",
            },
            keyCue: {
              fr: "Format A4 épuré sans photo ni prétention salariale, Personal Profile + résultats chiffrés.",
              en: "Clean A4 layout with no photo or salary field, Personal Profile + quantified results.",
            },
            fileUrl: "templates/CapStage_CV_UK_Australia.docx",
            ctaLabel: {
              fr: "[⬇ CV international (UK/EU A4 .docx)]",
              en: "[⬇ International CV (UK/EU A4 .docx)]",
            },
          },
        },
        specs: {
          photo: {
            status: "optional",
            fr: "Optionnelle (héritage UK / Commonwealth)",
            en: "Optional (UK / Commonwealth style)",
          },
          ageDob: {
            status: "forbidden",
            fr: "Non requis (privilégier Visa & Disponibilité)",
            en: "Not required (state Visa & Availability)",
          },
          length: {
            status: "moderate",
            fr: "1 à 2 pages (A4, 1 colonne ATS)",
            en: "1–2 pages (A4, 1-column ATS)",
          },
          atsStrictness: {
            status: "strict",
            fr: "Élevée (hub MNCs à Kuala Lumpur / Penang)",
            en: "High (Kuala Lumpur / Penang MNC hubs)",
          },
          coverLetter: {
            status: "optional",
            fr: "Optionnelle (Personal Profile en tête)",
            en: "Optional (Personal Profile at top)",
          },
          language: {
            status: "info",
            fr: "Anglais UK (multilinguisme très valorisé)",
            en: "UK English (multilingual skills prized)",
          },
          localVariant: {
            status: "info",
            fr: "CV Malaisie (Commonwealth + CGPA + Notice)",
            en: "Malaysia CV (Commonwealth + CGPA + Notice)",
          },
        },
        fr: {
          tabLabel: "Malaisie",
          title: "Malaisie (Kuala Lumpur & Penang)",
          badge: "COMMONWEALTH / MALAYSIA",
          summary:
            "Hérité du modèle britannique (Commonwealth), le CV malaisien reste sobre, 1 colonne ATS-friendly et sans photo obligatoire, avec un fort accent sur le CGPA, le multilinguisme et la disponibilité.",
          mustHave: [
            "Format épuré 1 colonne (1 à 2 pages A4) proche du CV britannique, avec un court « Personal Profile » en tête et « References available upon request » en pied de page.",
            "Préciser en en-tête ta disponibilité / préavis (« Availability / Notice ») et ton statut visa (« Student / Intern Pass via University Agreement »).",
            "N'indiquer une prétention de gratification (« Expected Salary ») QUE si l'annonce malaisienne le demande explicitement (fréquent sur JobStreet / portails locaux).",
            "Mettre en avant le CGPA équivalent sur 4.00 et ton profil multilingue (anglais courant + français, et toute langue asiatique en bonus — très apprécié dans les centres régionaux de KL).",
          ],
          frenchTraps: [
            "Ajouter systématiquement sa photo, son âge ou une mise en page graphique 2 colonnes alors que les MNCs de Kuala Lumpur utilisent des ATS stricts.",
            "Laisser le sujet du visa flou : les entreprises malaisiennes vérifient dès le tri si l'étudiant passe par un accord universitaire officiel.",
            "Oublier d'adapter l'orthographe britannique (analysed, organised, programme) héritée du système malaisien.",
          ],
          diplomaTips: [
            "Licence (Bac+3) → Bachelor's Degree (Hons) — indiquer le CGPA équivalent sur 4.00.",
            "Master / Grande École (Bac+5) → Master of Science (MSc) / Master in Management (MiM).",
            "Mentionner « First-Class / Upper Second-Class (2:1) Honours equivalent » parle immédiatement aux recruteurs formés au système britannique/malaisien.",
          ],
          skeletonText: `FIRSTNAME LASTNAME
Kuala Lumpur / Penang, Malaysia (Relocating) | +33 6 XX XX XX XX | email@university.edu | linkedin.com/in/yourprofile
Availability / Notice: [Immediate / May – Oct 2026] | Visa: Student / Intern Pass (University Agreement) | Expected Salary: [Only if requested in ad]

PERSONAL PROFILE
Multilingual Master's student specialising in [Finance / Supply Chain / Tech / Marketing], seeking a [4–6 month] internship in Malaysia. Strong analytical skills paired with regional APAC project adaptability.

EDUCATION
[Grande École / University] — City, France | Sept 2025 – June 2027
Master of Science (MSc) / Master in Management — CGPA equiv.: [3.70/4.00] (2:1 / First-Class Hons equiv.)

EXPERIENCE
[Company Name] — City, Country | May 2026 – Aug 2026
[Role Title] Intern
• Analysed regional KPIs across X units (+15% forecast accuracy).
• Automated Power BI reporting dashboards, saving 5 hours/week.

SKILLS & LANGUAGES
• Languages: English (Fluent — IELTS 7.5 / C1), French (Native), [Mandarin / Bahasa / Spanish: Basic]
• Tools: Excel (VBA), Power BI, SQL, Python, SAP (Basic)

REFERENCES
Available upon request.`,
        },
        en: {
          tabLabel: "Malaysia",
          title: "Malaysia (Kuala Lumpur & Penang)",
          badge: "COMMONWEALTH / MALAYSIA",
          summary:
            "Modelled on the UK Commonwealth standard: clean 1-column ATS layout with no mandatory headshot, highlighting CGPA, multilingual fluency, availability, and visa status.",
          mustHave: [
            "Keep a clean 1-column A4 layout (1–2 pages) with a concise Personal Profile at the top and “References available upon request” at the bottom.",
            "State Availability / Notice period and visa eligibility clearly in the header.",
            "Include “Expected Salary” ONLY when explicitly requested in the Malaysian job ad (common on local portals).",
            "Highlight your CGPA equivalent (out of 4.00) and multilingual profile — a major differentiator in KL/Penang regional hubs.",
          ],
          frenchTraps: [
            "Using graphic 2-column templates or adding age/photo unnecessarily when applying to KL multinational hubs.",
            "Leaving internship visa / university agreement details unclear.",
            "Mixing US and UK spelling (Malaysia follows British English conventions).",
          ],
          diplomaTips: [
            "Licence (3 yrs) → Bachelor's Degree (Hons) with CGPA equivalent out of 4.00.",
            "Master / Grande École (5 yrs) → Master of Science (MSc) or Master in Management (MiM).",
            "Honours equivalents (First-Class / 2:1) are immediately understood by Malaysian HR.",
          ],
          skeletonText: `FIRSTNAME LASTNAME
Kuala Lumpur / Penang, Malaysia (Relocating) | +33 6 XX XX XX XX | email@university.edu | linkedin.com/in/yourprofile
Availability / Notice: [Immediate / May – Oct 2026] | Visa: Student / Intern Pass (University Agreement) | Expected Salary: [Only if requested in ad]

PERSONAL PROFILE
Multilingual Master's student specialising in [Finance / Supply Chain / Tech / Marketing], seeking a [4–6 month] internship in Malaysia. Strong analytical skills paired with regional APAC project adaptability.

EDUCATION
[University / Business School] — City, France | Sept 2025 – June 2027
Master of Science (MSc) / Master in Management — CGPA equiv.: [3.70/4.00] (2:1 / First-Class Hons equiv.)

EXPERIENCE
[Company Name] — City, Country | May 2026 – Aug 2026
[Role Title] Intern
• Analysed regional KPIs across X units (+15% forecast accuracy).
• Automated Power BI reporting dashboards, saving 5 hours/week.

SKILLS & LANGUAGES
• Languages: English (Fluent — IELTS 7.5 / C1), French (Native), [Mandarin / Bahasa / Spanish: Basic]
• Tools: Excel (VBA), Power BI, SQL, Python, SAP (Basic)

REFERENCES
Available upon request.`,
        },
      },
      vn: {
        id: "vn",
        flags: ["vn"],
        templateUrl: "templates/CapStage_CV_Vietnam.docx",
        templateAltUrl: "templates/CapStage_CV_US_Canada_ATS.docx",
        templateAltLabelKey: "downloadAltSeaDocxBtn",
        dualTrack: {
          isDual: true,
          local: {
            tag: {
              fr: "🏢 Entreprise locale / traditionnelle",
              en: "🏢 Local / Traditional Company",
            },
            companies: {
              fr: "Entreprises vietnamiennes & PME locales (HCMC / Hanoï)",
              en: "Vietnamese companies & local SMEs (HCMC / Hanoi)",
            },
            formatName: {
              fr: "CV étudiant local 1 page",
              en: "Local 1-Page Student CV",
            },
            keyCue: {
              fr: "Photo formelle 3×4 cm, Career Objective en tête, GPA + bourses et scores IELTS/TOEIC.",
              en: "Formal 3×4 cm headshot, top Career Objective, GPA + scholarships & IELTS/TOEIC scores.",
            },
            fileUrl: "templates/CapStage_CV_Vietnam.docx",
            ctaLabel: {
              fr: "[⬇ CV local (Vietnam .docx)]",
              en: "[⬇ Local CV (Vietnam .docx)]",
            },
          },
          international: {
            tag: {
              fr: "🌍 Multinationale / Entreprise internationale",
              en: "🌍 Multinational / International Firm",
            },
            companies: {
              fr: "Multinationales étrangères, studios gaming & tech (HCMC / Hanoï)",
              en: "Foreign multinationals, gaming studios & global tech (HCMC / Hanoi)",
            },
            standardName: {
              fr: "CV à l'américaine ou européen (sans photo ni âge)",
              en: "US or European Resume (no photo or age)",
            },
            keyCue: {
              fr: "1 colonne ATS en anglais sans photo ni date de naissance, focalisé sur projets & impact.",
              en: "1-column English ATS layout with no photo or DOB, focused on projects & impact.",
            },
            fileUrl: "templates/CapStage_CV_US_Canada_ATS.docx",
            ctaLabel: {
              fr: "[⬇ CV international (US ATS .docx)]",
              en: "[⬇ International CV (US ATS .docx)]",
            },
          },
        },
        specs: {
          photo: {
            status: "required",
            fr: "Très courante (photo formelle 3×4 cm)",
            en: "Very common (formal 3×4 cm headshot)",
          },
          ageDob: {
            status: "optional",
            fr: "Facultatif (Nationalité + Disponibilité)",
            en: "Optional (Nationality + Availability)",
          },
          length: {
            status: "strict",
            fr: "1 page étudiant stricte (A4)",
            en: "Strict 1-page student CV (A4)",
          },
          atsStrictness: {
            status: "moderate",
            fr: "Modérée (Tech hubs HCMC / Hanoï)",
            en: "Moderate (HCMC / Hanoi tech hubs)",
          },
          coverLetter: {
            status: "optional",
            fr: "Career Objective obligatoire en haut",
            en: "Career Objective expected at top",
          },
          language: {
            status: "info",
            fr: "Anglais (IELTS / TOEIC / DET valorisés)",
            en: "English (IELTS / TOEIC / DET valued)",
          },
          localVariant: {
            status: "info",
            fr: "CV Vietnam : photo + Career Objective + Projets",
            en: "Vietnam CV: photo + Career Objective + Projects",
          },
        },
        fr: {
          tabLabel: "Vietnam",
          title: "Vietnam (Hô Chi Minh-Ville & Hanoï)",
          badge: "STANDARD VIETNAM",
          summary:
            "Au Vietnam (écosystème tech, gaming & industrie très dynamique à HCMC et Hanoï), les recruteurs attendent un CV étudiant 1 page net avec photo formelle, Career Objective immédiat et projets concrets.",
          mustHave: [
            "Placer un bloc « Career Objective » court (2–3 lignes) tout en haut précisant ton objectif de stage, tes dates et ton attrait pour le marché vietnamien.",
            "Photo professionnelle formelle (3×4 cm) en haut à droite — quasiment systématique au Vietnam (optionnelle uniquement dans quelques Big Tech américaines).",
            "Valoriser ton GPA, tes bourses éventuelles (mérite / mobilité) ainsi que tes projets concrets & activités associatives (« Activities & Projects »).",
            "Afficher clairement tes scores officiels d'anglais (IELTS, TOEIC ou Duolingo English Test) dans une section dédiée « Certifications & Languages ».",
          ],
          frenchTraps: [
            "Envoyer un CV de 2 pages pour un stage étudiant : au Vietnam, la norme étudiant/junior est 1 page synthétique et chiffrée.",
            "Oublier le « Career Objective » en haut du CV : les RH vietnamiens s'en servent en 5 secondes pour vérifier la cohérence du stage.",
            "Sous-estimer le poids des projets personnels/portfolio (notamment dans les studios tech/gaming comme Gameloft ou les startups de HCMC).",
          ],
          diplomaTips: [
            "Licence (Bac+3) → Bachelor's Degree + GPA équivalent sur 4.00.",
            "Master / Grande École (Bac+5) → Master of Science (M.Sc.) / Master in Management + bourses / mentions (« Merit Scholarship / Top 10% »).",
            "Indiquer « French University Internship Agreement » pour rassurer sur l'encadrement administratif du stage.",
          ],
          skeletonText: `FIRSTNAME LASTNAME
Ho Chi Minh City / Hanoi, Vietnam (Relocating) | email@university.edu | WhatsApp: +33 6 XX XX XX XX
linkedin.com/in/yourprofile | Nationality: French | Availability: [May – Aug 2026] | University Internship Agreement
[Formal Photo 3x4cm top-right]

CAREER OBJECTIVE
Driven Master's student in [Tech / Business / Supply Chain / Marketing] seeking a [4–6 month] internship in Ho Chi Minh City or Hanoi ([May – Aug 2026]), eager to contribute data-driven execution to Vietnam's fast-growing ecosystem.

EDUCATION
[Grande École / University] — City, France | Sept 2025 – June 2027
Master of Science (M.Sc.) / Master in Management — GPA equiv.: [3.75/4.00]
• Honors & Scholarships: [Merit Scholarship / Mobility Grant / Top 10%]

EXPERIENCE & INTERNSHIPS
[Company Name] — City, Country | May 2026 – Aug 2026
[Role Title] Intern
• Analyzed customer & supply KPIs across X product lines (+16% efficiency).
• Built automated Excel, SQL & Power BI reporting tools (-6 hours/week).

ACTIVITIES & PROJECTS
[Student Club / Portfolio Project] — [Role] | Sept 2025 – Present
• Led a team of X students delivering [project / event] for 250+ participants.

CERTIFICATIONS & LANGUAGES
• English: IELTS [7.5] / TOEIC [930/990] / DET [135] (Fluent — C1)
• Languages: French (Native), Vietnamese (Beginner — optional)
• Certificates & Tools: SQL, Python, Excel VBA, Power BI, [Certificate]`,
        },
        en: {
          tabLabel: "Vietnam",
          title: "Vietnam (Ho Chi Minh City & Hanoi)",
          badge: "VIETNAM STANDARD",
          summary:
            "In Vietnam's fast-growing tech, gaming, and manufacturing hubs (HCMC & Hanoi), recruiters expect a tight 1-page student CV with a formal headshot, top Career Objective, and tangible projects.",
          mustHave: [
            "Start immediately with a concise 2–3 line Career Objective naming your role focus, dates, and motivation for Vietnam.",
            "Include a formal 3×4 cm headshot top-right (standard across Vietnam, optional only for US-headquartered tech firms).",
            "Highlight GPA, scholarships/grants, and hands-on Activities & Projects.",
            "Feature official English scores (IELTS, TOEIC, or DET) clearly under Certifications & Languages.",
          ],
          frenchTraps: [
            "Submitting a 2-page CV as an undergraduate/Master's student instead of a sharp 1-page layout.",
            "Skipping the Career Objective at the top — Vietnamese HR scans it first.",
            "Underplaying portfolio projects or student clubs, especially for HCMC tech/gaming studios.",
          ],
          diplomaTips: [
            "Licence (3 yrs) → Bachelor's Degree + GPA equivalent out of 4.00.",
            "Master / Grande École (5 yrs) → Master of Science (M.Sc.) / Master in Management + Merit Scholarships.",
            "State “French University Internship Agreement” clearly for HR clarity.",
          ],
          skeletonText: `FIRSTNAME LASTNAME
Ho Chi Minh City / Hanoi, Vietnam (Relocating) | email@university.edu | WhatsApp: +33 6 XX XX XX XX
linkedin.com/in/yourprofile | Nationality: French | Availability: [May – Aug 2026] | University Internship Agreement
[Formal Photo 3x4cm top-right]

CAREER OBJECTIVE
Driven Master's student in [Tech / Business / Supply Chain / Marketing] seeking a [4–6 month] internship in Ho Chi Minh City or Hanoi ([May – Aug 2026]), eager to contribute data-driven execution to Vietnam's fast-growing ecosystem.

EDUCATION
[University / Business School] — City, France | Sept 2025 – June 2027
Master of Science (M.Sc.) / Master in Management — GPA equiv.: [3.75/4.00]
• Honors & Scholarships: [Merit Scholarship / Mobility Grant / Top 10%]

EXPERIENCE & INTERNSHIPS
[Company Name] — City, Country | May 2026 – Aug 2026
[Role Title] Intern
• Analyzed customer & supply KPIs across X product lines (+16% efficiency).
• Built automated Excel, SQL & Power BI reporting tools (-6 hours/week).

ACTIVITIES & PROJECTS
[Student Club / Portfolio Project] — [Role] | Sept 2025 – Present
• Led a team of X students delivering [project / event] for 250+ participants.

CERTIFICATIONS & LANGUAGES
• English: IELTS [7.5] / TOEIC [930/990] / DET [135] (Fluent — C1)
• Languages: French (Native), Vietnamese (Beginner — optional)
• Certificates & Tools: SQL, Python, Excel VBA, Power BI, [Certificate]`,
        },
      },
      id: {
        id: "id",
        flags: ["id"],
        templateUrl: "templates/CapStage_CV_Indonesie.docx",
        templateAltUrl: "templates/CapStage_CV_US_Canada_ATS.docx",
        templateAltLabelKey: "downloadAltSeaDocxBtn",
        dualTrack: {
          isDual: true,
          local: {
            tag: {
              fr: "🏢 Entreprise locale / traditionnelle",
              en: "🏢 Local / Traditional Company",
            },
            companies: {
              fr: "Entreprises indonésiennes traditionnelles & groupes locaux",
              en: "Traditional Indonesian firms & local conglomerates",
            },
            formatName: {
              fr: "CV local / Daftar Riwayat Hidup",
              en: "Local CV / Daftar Riwayat Hidup",
            },
            keyCue: {
              fr: "Équivalent GPA / IPK sur 4.00, vie associative (Student Leadership) très valorisée (sans religion ni état civil).",
              en: "GPA / IPK out of 4.00, strong Organizational & Student Leadership focus (skip religion/marital status).",
            },
            fileUrl: "templates/CapStage_CV_Indonesie.docx",
            ctaLabel: {
              fr: "[⬇ CV local (Indonésie .docx)]",
              en: "[⬇ Local CV (Indonesia .docx)]",
            },
          },
          international: {
            tag: {
              fr: "🌍 Multinationale / Entreprise internationale",
              en: "🌍 Multinational / International Firm",
            },
            companies: {
              fr: "Startups & multinationales (Workday, Glints, Greenhouse à Jakarta / Bali)",
              en: "Startups & multinationals (Workday, Glints, Greenhouse in Jakarta / Bali)",
            },
            standardName: {
              fr: "CV à l'américaine (US ATS 1 colonne sans infos perso)",
              en: "US-Style Resume (1-col ATS, no personal details)",
            },
            keyCue: {
              fr: "Format ATS 1 page strictement orienté métriques, zéro info personnelle superflue.",
              en: "Strict 1-page metrics-driven ATS resume with zero unnecessary personal biodata.",
            },
            fileUrl: "templates/CapStage_CV_US_Canada_ATS.docx",
            ctaLabel: {
              fr: "[⬇ CV international (US ATS .docx)]",
              en: "[⬇ International CV (US ATS .docx)]",
            },
          },
        },
        specs: {
          photo: {
            status: "optional",
            fr: "Déconseillée en startups/MNCs (ATS 1 col)",
            en: "Skip for startups/MNCs (1-col ATS)",
          },
          ageDob: {
            status: "forbidden",
            fr: "Ne PAS mettre religion ni statut marital",
            en: "Do NOT add religion or marital status",
          },
          length: {
            status: "strict",
            fr: "1 page stricte (hybride ATS)",
            en: "Strict 1 page (ATS hybrid)",
          },
          atsStrictness: {
            status: "strict",
            fr: "Élevée (startups Jakarta & MNCs)",
            en: "High (Jakarta startups & MNCs)",
          },
          coverLetter: {
            status: "optional",
            fr: "Courte dans l'email / LinkedIn",
            en: "Short note in email / LinkedIn",
          },
          language: {
            status: "info",
            fr: "Anglais (Bahasa = bonus apprécié)",
            en: "English (Bahasa = nice bonus)",
          },
          localVariant: {
            status: "info",
            fr: "CV Indonésie : IPK / 4.00 + Student Leadership",
            en: "Indonesia CV: IPK / 4.00 + Student Leadership",
          },
        },
        fr: {
          tabLabel: "Indonésie",
          title: "Indonésie (Jakarta & Bali)",
          badge: "STANDARD INDONÉSIE / ATS",
          summary:
            "Dans les startups tech et multinationales de Jakarta/Bali, le CV hybride ATS 1 colonne s'impose : équivalent GPA / IPK sur 4.00 et forte mise en valeur de l'engagement associatif (« Organizational & Student Leadership »).",
          mustHave: [
            "Format 1 colonne ATS-friendly strictement professionnel (0 tableau dans le corps, résultats chiffrés).",
            "Afficher ton équivalent académique en « GPA / IPK (out of 4.00) » : l'IPK (Indeks Prestasi Kumulatif) est le repère de tous les recruteurs indonésiens.",
            "Consacrer une vraie section « Organizational & Student Leadership » à tes responsabilités associatives, BDE, junior-entreprises ou projets étudiants — c'est un critère majeur en Indonésie.",
            "Préciser WhatsApp (+33...), disponibilité exacte et « University Internship Agreement » dans l'en-tête.",
          ],
          frenchTraps: [
            "Copier un vieux modèle local indonésien contenant « Religion », « Marital Status » ou « Date of Birth » : à éviter absolument pour les startups et MNCs (Jakarta/Bali).",
            "Reléguer la vie associative à une ligne « Loisirs » alors que les RH indonésiens évaluent énormément le leadership étudiant et la gestion d'équipe.",
            "Ne pas convertir sa moyenne française (/20) en équivalent GPA / IPK sur 4.00.",
          ],
          diplomaTips: [
            "Licence (Bac+3) → Bachelor's Degree (S1 equivalent) — préciser « GPA / IPK equiv.: X.XX / 4.00 ».",
            "Master / Grande École (Bac+5) → Master of Science (M.Sc.) / Master in Management (S2 equivalent).",
            "Valoriser les certifications reconnues (Google Data Analytics, Bloomberg, HubSpot, AWS) dans « Skills & Certifications ».",
          ],
          skeletonText: `FIRSTNAME LASTNAME
Jakarta / Bali, Indonesia (Relocating) | +33 6 XX XX XX XX (WhatsApp) | email@university.edu | linkedin.com/in/yourprofile
Nationality: French | Availability: [May 2026 – Aug 2026] | University Internship Agreement
(Note: Do NOT include religion or marital status for startups & MNCs)

EDUCATION
[Grande École / University] — City, France | Sept 2025 – June 2027
Master of Science (M.Sc.) / Master in Management — GPA / IPK equiv.: [3.75 / 4.00]
• Coursework: Southeast Asia Strategy, Digital Growth, Corporate Finance, Data Analytics

EXPERIENCE & INTERNSHIPS
[Company Name] — City, Country | May 2026 – Aug 2026
[Role Title] Intern
• Executed data analysis across X commercial channels (+18% conversion rate).
• Automated weekly KPI tracking using SQL, Excel & Power BI (-35% overhead).

ORGANIZATIONAL & STUDENT LEADERSHIP
[Head of Partnerships / VP] — [Student Organization], France | Sept 2025 – Present
• Managed a committee of 12 students and secured €15,000 in sponsorships (+25% YoY).
• Organized an international campus conference welcoming 400+ attendees.

SKILLS & CERTIFICATIONS
• Technical: Excel (VBA), SQL, Python, Power BI, Tableau, Figma, Google Analytics
• Languages: English (Fluent — IELTS 7.5 / TOEFL 105), French (Native), Bahasa Indonesia (Basic — optional)
• Certifications: [Google Data Analytics / Bloomberg / HubSpot / AWS]`,
        },
        en: {
          tabLabel: "Indonesia",
          title: "Indonesia (Jakarta & Bali)",
          badge: "INDONESIA / ATS STANDARD",
          summary:
            "For Jakarta and Bali startups and MNCs, use a crisp 1-column ATS-friendly layout featuring your GPA / IPK equivalent (out of 4.00) and a dedicated Organizational & Student Leadership section.",
          mustHave: [
            "Stick to a clean 1-column ATS-friendly format with quantified impact bullets (no personal/religious fields).",
            "Display your academic score as “GPA / IPK (out of 4.00)” — IPK is the universal Indonesian university benchmark.",
            "Dedicate a full “Organizational & Student Leadership” section to student committees, clubs, and campus projects — Indonesian HR weighs leadership heavily.",
            "Include WhatsApp number, exact internship window, and “University Internship Agreement” in the header.",
          ],
          frenchTraps: [
            "Adding religion, marital status, or personal biodata from outdated local CV templates — omit these for startups and MNCs.",
            "Burying student leadership in a 1-line “Interests” footer instead of giving it a full section.",
            "Leaving French /20 grades unconverted instead of showing a 4.00 GPA / IPK equivalent.",
          ],
          diplomaTips: [
            "Licence (3 yrs) → Bachelor's Degree (S1 equivalent) + GPA / IPK out of 4.00.",
            "Master / Grande École (5 yrs) → Master of Science (M.Sc.) / Master in Management (S2 equivalent).",
            "List recognised certificates (Google, AWS, HubSpot, Bloomberg) under Skills & Certifications.",
          ],
          skeletonText: `FIRSTNAME LASTNAME
Jakarta / Bali, Indonesia (Relocating) | +33 6 XX XX XX XX (WhatsApp) | email@university.edu | linkedin.com/in/yourprofile
Nationality: French | Availability: [May 2026 – Aug 2026] | University Internship Agreement
(Note: Do NOT include religion or marital status for startups & MNCs)

EDUCATION
[University / Business School] — City, France | Sept 2025 – June 2027
Master of Science (M.Sc.) / Master in Management — GPA / IPK equiv.: [3.75 / 4.00]
• Coursework: Southeast Asia Strategy, Digital Growth, Corporate Finance, Data Analytics

EXPERIENCE & INTERNSHIPS
[Company Name] — City, Country | May 2026 – Aug 2026
[Role Title] Intern
• Executed data analysis across X commercial channels (+18% conversion rate).
• Automated weekly KPI tracking using SQL, Excel & Power BI (-35% overhead).

ORGANIZATIONAL & STUDENT LEADERSHIP
[Head of Partnerships / VP] — [Student Organization], France | Sept 2025 – Present
• Managed a committee of 12 students and secured €15,000 in sponsorships (+25% YoY).
• Organized an international campus conference welcoming 400+ attendees.

SKILLS & CERTIFICATIONS
• Technical: Excel (VBA), SQL, Python, Power BI, Tableau, Figma, Google Analytics
• Languages: English (Fluent — IELTS 7.5 / TOEFL 105), French (Native), Bahasa Indonesia (Basic — optional)
• Certifications: [Google Data Analytics / Bloomberg / HubSpot / AWS]`,
        },
      },
    },
  },
];

// Exposé globalement pour faciliter le branchement du comparateur (Étape 2)
window.CAPSTAGE_CV_MODELS = CV_MODELS;

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_LANG_KEY = "capstage_lang";
  const STORAGE_OFFERS_STATE_KEY = "capstage_offers_state";

  function getOffersReturnHref() {
    try {
      const saved = sessionStorage.getItem(STORAGE_OFFERS_STATE_KEY) || "";
      if (saved) {
        return `index.html?${saved}#offres-db`;
      }
    } catch (_) {
      // Ignore si sessionStorage est restreint
    }
    return "index.html#offres-db";
  }

  function syncStaticReturnLinks() {
    const returnHref = getOffersReturnHref();
    document.querySelectorAll('a[href^="index.html#offres-db"]').forEach((link) => {
      link.setAttribute("href", returnHref);
    });
  }

  const translations = {
    fr: {
      pageTitle: "CapStage.OS — Guides & Modèles de CV Internationaux",
      skipToContent: "Aller au contenu principal",
      navBrandAria: "CapStage - Retour aux offres",
      navMainAria: "Navigation principale",
      navOffers: "[OFFRES]",
      navCvGuides: "[📄 GUIDES CV]",
      navReadme: "[À PROPOS]",
      navAlerts: "[ALERTES EMAIL]",
      navAlertsShort: "[🔔 ALERTES]",
      langToggleAria: "Passer le site en anglais (Switch to English)",

      cvHeroWinTitle: "🗂️ cv_studio.exe",
      cvHeroBadge: "STUDIO CV INTERNATIONAL • 6 STANDARDS",
      cvHeroTitle: "Adapte ton CV aux codes du pays visé.",
      cvHeroSubtitle:
        "Un CV français classique (photo, âge, 2 colonnes Canva) est souvent rejeté automatiquement à l'étranger. Choisis ta zone pour voir les vraies règles locales et télécharger gratuitement le bon template Word (.docx).",
      cvSelectorAria: "Choisir un modèle de CV par pays",
      cvSelectorLabel: "MODÈLE CIBLE :",
      cvSubTabsLabel: "PAYS ASEAN :",
      cvSubTabsAria: "Choisir un pays d'Asie du Sud-Est",

      dualTrackHeading: "⚡ DOUBLE STANDARD DANS CE PAYS : QUEL CV ENVOYER ?",
      dualTrackTip:
        "Astuce : si l'annonce est en anglais sur CapStage ou via Greenhouse/Lever/Workday, utilise presque toujours la colonne de droite.",
      singleTrackBadge: "✓ Standard unique",
      dualBadgePill: "⚡ 2 FORMATS",
      dualCompaniesLabel: "Entreprises visées :",
      dualCueLabel: "Repère clé :",
      dualDownloadLocalBtn: "[⬇ Télécharger le CV local (.docx)]",
      dualDownloadIntlBtn: "[⬇ Télécharger le CV international (.docx)]",

      cvDocWinPrefix: "📄 modele_cv",
      specPhotoLabel: "Photo",
      specAgeLabel: "Âge / Naissance",
      specLengthLabel: "Pages",
      specAtsLabel: "Compatibilité ATS",

      sectionMustHave: "✓ Ce que les recruteurs attendent",
      sectionFrenchTraps: "⚠ Pièges classiques pour un étudiant FR",
      sectionDiplomaTips: "🎓 Équivalences & intitulés de diplômes",

      previewCaption: "APERÇU STRUCTUREL DU MODÈLE",
      previewSkeletonToggle: "[👁 Voir le texte brut à copier]",
      cvLiveAnnounce: "Modèle de CV affiché :",
      wfJpChrono: "Chronologique",
      wfJpMotif: "Motivation & points forts intégrés",
      wfDachCefr: "CECRL",
      copySkeletonBtn: "[📋 Copier la structure prête à remplir]",
      copySkeletonDone: "[✓ Copié !]",
      downloadDocxBtn: "[⬇ Télécharger le template (.docx)]",
      downloadAltDocxBtn: "[⬇ Alternative internationale / Tech (.docx)]",
      downloadAltSeaDocxBtn: "[⬇ Alternative Big Tech / Singapour (.docx)]",
      downloadSoonBtn: "[⬇ Fichiers .docx bientôt disponibles]",
      backToOffersBtn: "[← Retour aux offres de stage]",

      jpNoteTitle: "Alternative Startups / Tech (Gaishikei)",
      jpNoteBody:
        "Chez Mercari, Woven by Toyota ou les filiales internationales à Tokyo, envoie plutôt un Resume 1 page en anglais (format US, sans photo).",
      krTabLocal: "Iryeokseo (이력서)",
      krTabGlobal: "Global Tech (EN)",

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
      modalCountryPlaceholder: "Ex. Japon, États-Unis, Corée, Suisse...",
      modalDomainLabel: "Domaine *",
      formDomainPlaceholder: "Choisir un domaine",
      modalSubmitBtn: "Activer mon alerte gratuite →",
      modalDisclaimer: "Zéro spam • Désinscription libre à tout moment.",

      formSending: "Envoi en cours...",
      formSuccessProd:
        "🎉 C'est noté ! Tu recevras les prochaines offres correspondant à ta recherche dès leur sortie.",
      formErrorValidation:
        "⚠️ Vérifie ton adresse e-mail et les champs obligatoires, puis réessaie.",
      formErrorRateLimit:
        "⚠️ Trop de tentatives rapprochées. Patiente quelques secondes puis clique à nouveau.",
      formErrorNetwork:
        "⚠️ Impossible de contacter le serveur (connexion ou bloqueur). Tes champs sont conservés : réessaie dans un instant.",
    },
    en: {
      pageTitle: "CapStage.OS — International CV & Resume Guides",
      skipToContent: "Skip to main content",
      navBrandAria: "CapStage - Back to offers",
      navMainAria: "Main navigation",
      navOffers: "[OFFERS]",
      navCvGuides: "[📄 CV GUIDES]",
      navReadme: "[ABOUT]",
      navAlerts: "[EMAIL ALERTS]",
      navAlertsShort: "[🔔 ALERTS]",
      langToggleAria: "Switch language to French (Passer en français)",

      cvHeroWinTitle: "🗂️ cv_studio.exe",
      cvHeroBadge: "INTERNATIONAL CV STUDIO • 6 STANDARDS",
      cvHeroTitle: "Adapt your CV to the country you're targeting.",
      cvHeroSubtitle:
        "A typical French CV (headshot, age, two-column Canva layout) is frequently auto-rejected abroad. Pick a target region to review local rules and download the right free Word (.docx) template.",
      cvSelectorAria: "Select a CV model by region",
      cvSelectorLabel: "TARGET MODEL:",
      cvSubTabsLabel: "ASEAN COUNTRY:",
      cvSubTabsAria: "Choose a Southeast Asian country",

      dualTrackHeading: "⚡ DUAL STANDARD IN THIS COUNTRY: WHICH CV TO SEND?",
      dualTrackTip:
        "Tip: if the job posting is in English on CapStage or via Greenhouse/Lever/Workday, almost always use the right column.",
      singleTrackBadge: "✓ Single standard",
      dualBadgePill: "⚡ 2 FORMATS",
      dualCompaniesLabel: "Target companies:",
      dualCueLabel: "Key cue:",
      dualDownloadLocalBtn: "[⬇ Download local CV (.docx)]",
      dualDownloadIntlBtn: "[⬇ Download international CV (.docx)]",

      cvDocWinPrefix: "📄 cv_model",
      specPhotoLabel: "Photo",
      specAgeLabel: "Age / DOB",
      specLengthLabel: "Length",
      specAtsLabel: "ATS Strictness",

      sectionMustHave: "✓ What local recruiters expect",
      sectionFrenchTraps: "⚠ Classic traps for students from France",
      sectionDiplomaTips: "🎓 Degree & title equivalents",

      previewCaption: "STRUCTURAL MODEL WIREFRAME",
      previewSkeletonToggle: "[👁 Preview plain-text skeleton]",
      cvLiveAnnounce: "CV guide displayed:",
      wfJpChrono: "Chronological",
      wfJpMotif: "Integrated Motivation & Self-PR",
      wfDachCefr: "CEFR",
      copySkeletonBtn: "[📋 Copy ready-to-fill structure]",
      copySkeletonDone: "[✓ Copied!]",
      downloadDocxBtn: "[⬇ Download template (.docx)]",
      downloadAltDocxBtn: "[⬇ International / Tech alternative (.docx)]",
      downloadAltSeaDocxBtn: "[⬇ Big Tech / Singapore alternative (.docx)]",
      downloadSoonBtn: "[⬇ .docx templates coming soon]",
      backToOffersBtn: "[← Back to internship offers]",

      jpNoteTitle: "Startups / Global Tech Alternative",
      jpNoteBody:
        "For Mercari, Woven by Toyota, or global offices in Tokyo, send a 1-page US-style English resume (no photo) instead.",
      krTabLocal: "Iryeokseo (이력서)",
      krTabGlobal: "Global Tech (EN)",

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
      modalCountryPlaceholder: "E.g. Japan, United States, South Korea, Switzerland...",
      modalDomainLabel: "Field *",
      formDomainPlaceholder: "Choose a field",
      modalSubmitBtn: "Enable my free alert →",
      modalDisclaimer: "Zero spam • Unsubscribe anytime in one click.",

      formSending: "Sending...",
      formSuccessProd:
        "🎉 You're on the list! You'll receive the next matching internship offers as soon as they drop.",
      formErrorValidation:
        "⚠️ Please check your email address and required fields, then try again.",
      formErrorRateLimit:
        "⚠️ Too many attempts. Wait a few seconds and click again.",
      formErrorNetwork:
        "⚠️ Could not reach the server (network or blocker). Your inputs are saved — try again shortly.",
    },
  };

  const DOMAIN_EN_MAP = {
    Informatique: "IT & Tech",
    "Business Development": "Business Development",
    Marketing: "Marketing",
    Design: "Design",
    "Jeux Vidéo": "Video Games",
    "Transport & Logistique": "Transport & Logistics",
    Finance: "Finance",
    "Mode & Luxe": "Fashion & Luxury",
    Autre: "Other",
  };

  // --- DOM ---
  const langToggleBtn = document.getElementById("langToggleBtn");
  const modelSelectorBar = document.getElementById("cvModelSelector");
  const cvDocSection = document.getElementById("cvDocSection");
  const cvDocWinTitle = document.getElementById("cvDocWinTitle");
  const cvModelContent = document.getElementById("cvModelContent");
  const cvLiveStatus = document.getElementById("cvLiveStatus");

  // Modale alerte email
  const alertModal = document.getElementById("alertModal");
  const openModalBtn = document.getElementById("openModalBtn");
  const footerOpenModalBtn = document.getElementById("footerOpenModalBtn");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const modalEmailInput = document.getElementById("modalEmail");
  const modalDomainSelect = document.getElementById("modalDomain");

  let currentLang = "fr";
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === "en" || saved === "fr") {
      currentLang = saved;
    }
  } catch (_) {
    // Ignore si localStorage est restreint
  }

  let activeModelId = CV_MODELS[0].id;
  let activeSubModelId = null;
  let hasInitialModelParam = false;
  let copyResetTimer = null;
  let lastFocusedElement = null;

  function findParentForSub(subId) {
    return CV_MODELS.find((m) => m.subModels && m.subModels[subId]) || null;
  }

  function getActiveEntry() {
    const parent = CV_MODELS.find((m) => m.id === activeModelId) || CV_MODELS[0];
    if (parent.subModels) {
      const subKey =
        activeSubModelId && parent.subModels[activeSubModelId]
          ? activeSubModelId
          : parent.defaultSubModel || Object.keys(parent.subModels)[0];
      activeSubModelId = subKey;
      return { parent, entry: parent.subModels[subKey], subKey };
    }
    activeSubModelId = null;
    return { parent, entry: parent, subKey: null };
  }

  function updateBrowserUrl(push = false) {
    try {
      if (window.history) {
        const qs = activeSubModelId
          ? `?model=${encodeURIComponent(activeModelId)}&sub=${encodeURIComponent(activeSubModelId)}`
          : `?model=${encodeURIComponent(activeModelId)}`;
        if (push && typeof window.history.pushState === "function" && window.location.search !== qs) {
          window.history.pushState(null, "", qs);
        } else if (typeof window.history.replaceState === "function") {
          window.history.replaceState(null, "", qs);
        }
      }
    } catch (_) {
      // Ignore si ouvert en file://
    }
  }

  function syncModelFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = (params.get("model") || "").trim().toLowerCase();
    const fromSub = (params.get("sub") || "").trim().toLowerCase();
    const fromHash = window.location.hash.replace(/^#/, "").trim().toLowerCase();
    const candidate = fromQuery || fromHash;

    if (candidate) {
      const directModel = CV_MODELS.find((m) => m.id === candidate);
      if (directModel) {
        activeModelId = directModel.id;
        activeSubModelId = directModel.subModels
          ? fromSub && directModel.subModels[fromSub]
            ? fromSub
            : directModel.defaultSubModel
          : null;
        return Boolean(fromQuery);
      }

      const parentViaSub = findParentForSub(candidate);
      if (parentViaSub) {
        activeModelId = parentViaSub.id;
        activeSubModelId = candidate;
        return Boolean(fromQuery);
      }
    }
    activeModelId = CV_MODELS[0].id;
    activeSubModelId = null;
    return false;
  }

  hasInitialModelParam = syncModelFromUrl();

  window.addEventListener("popstate", () => {
    syncModelFromUrl();
    clearTimeout(copyResetTimer);
    renderSelectorBar();
    renderActiveModel({ announce: true });
  });

  function getScrollBehavior() {
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return reduced ? "auto" : "smooth";
  }

  function t(key) {
    return (translations[currentLang] && translations[currentLang][key]) || translations.fr[key] || key;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
  }

  function getFlagsHtml(codes) {
    return (codes || [])
      .map((code) => `<span class="fi fi-${escapeHtml(code.toLowerCase())}" aria-hidden="true"></span>`)
      .join("");
  }

  function getSpecStatusClass(status) {
    if (status === "forbidden") return "spec-pill-danger";
    if (status === "required") return "spec-pill-warn";
    if (status === "strict") return "spec-pill-accent";
    return "spec-pill-neutral";
  }

  // --- Wireframes fidèles (HTML/CSS pur, zéro image cassée) ---
  function renderWireframeHtml(model) {
    if (model.id === "us-ca") {
      return `
        <div class="wf-sheet wf-us-ca" aria-hidden="true">
          <div class="wf-us-header">
            <div class="wf-name">ALEXANDRE MARTIN</div>
            <div class="wf-contact">New York / Relocation (J-1 Eligible) • +33 6 00 • email@school.edu • linkedin</div>
          </div>
          <div class="wf-sec-title">EDUCATION</div>
          <div class="wf-row-split"><strong>ESSEC / HEC / University — M.Sc. Management</strong><span>Expected 2027</span></div>
          <div class="wf-line wf-line-sub">Relevant Coursework: Corporate Finance, Analytics, Supply Chain</div>

          <div class="wf-sec-title">EXPERIENCE</div>
          <div class="wf-row-split"><strong>Global Corp — Business Analyst Intern</strong><span>05/2026 – 08/2026</span></div>
          <ul class="wf-bullets">
            <li>Automated weekly KPI tracking in SQL, cutting prep time by <strong>35%</strong>.</li>
            <li>Built pricing model across 12 accounts generating <strong>+$180K</strong> ARR.</li>
          </ul>

          <div class="wf-sec-title">PROJECTS &amp; SKILLS</div>
          <ul class="wf-bullets">
            <li><strong>Forecasting App (Python):</strong> Reduced stockout rate by <strong>14%</strong>.</li>
            <li><strong>Skills:</strong> SQL, Python, Excel VBA, English (C1), French (Native).</li>
          </ul>
        </div>
      `;
    }

    if (model.id === "uk-au") {
      return `
        <div class="wf-sheet wf-uk-au" aria-hidden="true">
          <div class="wf-uk-header">
            <div class="wf-name">CAMILLE DUBOIS</div>
            <div class="wf-contact">London, UK / Sydney, AU • Working Holiday / Visa Eligible • email@uni.edu</div>
          </div>
          <div class="wf-profile-box">
            <div class="wf-mini-label">PERSONAL PROFILE</div>
            <p>Final-year Master's student specialising in Operations &amp; Strategy, available 6 months. Analysed regional KPIs and organised cross-market rollouts.</p>
          </div>
          <div class="wf-sec-title">EXPERIENCE</div>
          <div class="wf-row-split"><strong>Operations Intern — EuroLogistics</strong><span>May – Aug 2026</span></div>
          <ul class="wf-bullets">
            <li>Improved on-time delivery rate by <strong>11%</strong> across 4 hubs.</li>
          </ul>
          <div class="wf-sec-title">EDUCATION</div>
          <div class="wf-row-split"><strong>MSc in Management (2:1 Hons equiv.)</strong><span>2025 – 2027</span></div>
          <div class="wf-uk-footer">References available upon request.</div>
        </div>
      `;
    }

    if (model.id === "jp") {
      return `
        <div class="wf-sheet wf-jp" aria-hidden="true">
          <div class="wf-jp-top">
            <div class="wf-jp-id">
              <div class="wf-jp-heading">履 歴 書 <small>RIREKISHO (JIS)</small></div>
              <div class="wf-jp-cell"><span>氏名</span> MARTIN ALEXANDRE</div>
              <div class="wf-jp-cell"><span>生年月日</span> 2003年 04月 12日 (23歳)</div>
              <div class="wf-jp-cell"><span>現住所</span> Tokyo / Paris • JLPT N2</div>
            </div>
            <div class="wf-photo-box">
              <span>PHOTO</span>
              <small>30×40mm</small>
            </div>
          </div>
          <div class="wf-jp-table">
            <div class="wf-jp-tr wf-jp-th"><span>年 (Y)</span><span>月 (M)</span><span>学歴・職歴 (${escapeHtml(t("wfJpChrono"))})</span></div>
            <div class="wf-jp-tr"><span>2022</span><span>09</span><span>University Bachelor 入学 (Enrolled)</span></div>
            <div class="wf-jp-tr"><span>2025</span><span>06</span><span>University Bachelor 卒業 (Graduated)</span></div>
            <div class="wf-jp-tr"><span>2026</span><span>05</span><span>Tech Corp インターン参加 (Intern)</span></div>
            <div class="wf-jp-tr"><span>2027</span><span>06</span><span>Master's 卒業見込み (Expected)</span></div>
          </div>
          <div class="wf-jp-box">
            <strong>志望動機 / 自己PR :</strong> ${escapeHtml(t("wfJpMotif"))}
          </div>
          <div class="wf-alt-note">
            <strong>⚡ ${escapeHtml(t("jpNoteTitle"))} :</strong> ${escapeHtml(t("jpNoteBody"))}
          </div>
        </div>
      `;
    }

    if (model.id === "kr") {
      return `
        <div class="wf-sheet wf-kr" aria-hidden="true">
          <div class="wf-kr-split">
            <div class="wf-kr-pane">
              <div class="wf-kr-pane-tag">${escapeHtml(t("krTabLocal"))}</div>
              <div class="wf-kr-head">
                <div class="wf-photo-box wf-photo-sm"><span>3.5×4.5</span></div>
                <div class="wf-kr-meta">
                  <div><strong>성명</strong> A. Martin</div>
                  <div><strong>생년</strong> 2003.04</div>
                  <div><strong>비자</strong> H-1 / D-2</div>
                </div>
              </div>
              <div class="wf-kr-rows">
                <div><span>2025.09</span> 석사 (Master)</div>
                <div><span>2026.05</span> 인턴 (Intern)</div>
                <div><span>TOPIK</span> Level 3</div>
              </div>
            </div>
            <div class="wf-kr-pane wf-kr-pane-global">
              <div class="wf-kr-pane-tag wf-kr-tag-blue">${escapeHtml(t("krTabGlobal"))}</div>
              <div class="wf-name wf-name-sm">ALEXANDRE MARTIN</div>
              <div class="wf-contact">Seoul (H-1) • GitHub • Portfolio</div>
              <div class="wf-sec-title wf-sec-sm">EXPERIENCE</div>
              <ul class="wf-bullets wf-bullets-sm">
                <li>Shipped feature (+22% retention).</li>
                <li>SQL / Python / Figma stack.</li>
              </ul>
              <div class="wf-sec-title wf-sec-sm">PROJECTS</div>
              <div class="wf-line wf-line-sub">Live Portfolio &amp; Case Studies →</div>
            </div>
          </div>
        </div>
      `;
    }

    if (model.id === "th") {
      return `
        <div class="wf-sheet wf-sea" aria-hidden="true">
          <div class="wf-sea-top">
            <div>
              <div class="wf-name wf-sea-name">ALEXANDRE MARTIN</div>
              <div class="wf-contact">Bangkok, Thailand • email@uni.edu • LINE ID (opt.)</div>
              <div class="wf-sea-meta">Nationality: French • Avail: May–Aug 2026 • Non-Immigrant ED</div>
            </div>
            <div class="wf-photo-box wf-photo-sea">
              <span>PHOTO</span>
              <small>3.5×4.5</small>
            </div>
          </div>
          <div class="wf-sec-title wf-sea-sec">EDUCATION</div>
          <div class="wf-row-split"><strong>M.Sc. Management (GPA 3.70/4.00)</strong><span>2025 – 2027</span></div>
          <div class="wf-line wf-line-sub">English: <strong>TOEIC 935/990</strong> • IELTS 7.5</div>
          <div class="wf-sec-title wf-sea-sec">EXPERIENCE</div>
          <div class="wf-row-split"><strong>Operations Intern — Regional Group</strong><span>05–08/2026</span></div>
          <ul class="wf-bullets">
            <li>Built Power BI dashboards across 4 hubs (<strong>+14%</strong> efficiency).</li>
          </ul>
          <div class="wf-sec-title wf-sea-sec">REFERENCES (2 NAMED)</div>
          <div class="wf-line wf-line-sub">1. [Manager Name], [Company] — manager@corp.com</div>
          <div class="wf-line wf-line-sub">2. [Academic Advisor], [University] — prof@uni.edu</div>
        </div>
      `;
    }

    if (model.id === "my") {
      return `
        <div class="wf-sheet wf-uk-au" aria-hidden="true">
          <div class="wf-uk-header">
            <div class="wf-name">CAMILLE DUBOIS</div>
            <div class="wf-contact">Kuala Lumpur, Malaysia • Avail: May–Oct 2026 • Intern Pass</div>
            <div class="wf-line wf-line-sub">Expected Salary: [Only if requested in ad]</div>
          </div>
          <div class="wf-profile-box">
            <div class="wf-mini-label">PERSONAL PROFILE</div>
            <p>Multilingual Master's student in Supply Chain &amp; Finance, ready to join regional APAC hubs in KL/Penang.</p>
          </div>
          <div class="wf-sec-title">EDUCATION</div>
          <div class="wf-row-split"><strong>MSc Management (CGPA 3.70 / 4.00)</strong><span>2025 – 2027</span></div>
          <div class="wf-sec-title">EXPERIENCE &amp; LANGUAGES</div>
          <ul class="wf-bullets">
            <li>Analysed APAC KPIs (+15% forecast accuracy).</li>
            <li><strong>Languages:</strong> EN (Fluent), FR (Native), Mandarin/Bahasa (Basic).</li>
          </ul>
          <div class="wf-uk-footer">References available upon request.</div>
        </div>
      `;
    }

    if (model.id === "vn") {
      return `
        <div class="wf-sheet wf-sea" aria-hidden="true">
          <div class="wf-sea-top">
            <div>
              <div class="wf-name wf-sea-name">LUCAS MOREAU</div>
              <div class="wf-contact">Ho Chi Minh City / Hanoi • WhatsApp • email@uni.edu</div>
              <div class="wf-sea-meta">Nationality: French • May–Aug 2026 • Univ. Agreement</div>
            </div>
            <div class="wf-photo-box wf-photo-sea">
              <span>PHOTO</span>
              <small>3×4 cm</small>
            </div>
          </div>
          <div class="wf-profile-box wf-sea-objective">
            <div class="wf-mini-label wf-sea-label">CAREER OBJECTIVE</div>
            <p>Master's student targeting a 4–6 month tech/business internship in Vietnam's digital ecosystem.</p>
          </div>
          <div class="wf-sec-title wf-sea-sec">EDUCATION &amp; SCHOLARSHIPS</div>
          <div class="wf-row-split"><strong>M.Sc. (GPA 3.75/4.00 • Merit Grant)</strong><span>2025 – 2027</span></div>
          <div class="wf-sec-title wf-sea-sec">EXPERIENCE &amp; ACTIVITIES</div>
          <ul class="wf-bullets">
            <li>Automated SQL/Power BI reporting (<strong>-6h/week</strong>).</li>
            <li>Led 250+ student tech &amp; case study initiative.</li>
          </ul>
          <div class="wf-line wf-line-sub"><strong>Scores:</strong> IELTS 7.5 • TOEIC 930 • DET 135</div>
        </div>
      `;
    }

    if (model.id === "id") {
      return `
        <div class="wf-sheet wf-us-ca" aria-hidden="true">
          <div class="wf-uk-header">
            <div class="wf-name">INÈS LAURENT</div>
            <div class="wf-contact">Jakarta / Bali • WhatsApp • email@uni.edu • Univ. Agreement</div>
            <div class="wf-line wf-line-sub">1-col ATS (no religion / marital status)</div>
          </div>
          <div class="wf-sec-title">EDUCATION</div>
          <div class="wf-row-split"><strong>M.Sc. Management — GPA / IPK: 3.75 / 4.00</strong><span>2025 – 2027</span></div>
          <div class="wf-sec-title">EXPERIENCE &amp; INTERNSHIPS</div>
          <ul class="wf-bullets">
            <li>Data analysis across commercial channels (<strong>+18%</strong> conversion).</li>
          </ul>
          <div class="wf-sec-title">ORGANIZATIONAL &amp; STUDENT LEADERSHIP</div>
          <div class="wf-row-split"><strong>VP Partnerships — Student Association</strong><span>2025 – Present</span></div>
          <ul class="wf-bullets">
            <li>Led 12-student committee; secured <strong>€15K</strong> (+25% YoY) for 400+ attendees.</li>
          </ul>
          <div class="wf-line wf-line-sub"><strong>Skills &amp; Certs:</strong> SQL, Python, Power BI, IELTS 7.5</div>
        </div>
      `;
    }

    // DACH (Allemagne & Suisse)
    return `
      <div class="wf-sheet wf-dach" aria-hidden="true">
        <div class="wf-dach-top">
          <div>
            <div class="wf-mini-label">LEBENSLAUF</div>
            <div class="wf-name">LÉA BERNARD</div>
            <div class="wf-contact">München / Zürich • Pflichtpraktikum</div>
            <div class="wf-contact">email@school.fr • +33 6 00 • Geb. 12.04.2003</div>
          </div>
          <div class="wf-photo-box">
            <span>FOTO</span>
            <small>Pro</small>
          </div>
        </div>
        <div class="wf-sec-title">BERUFSERFAHRUNG</div>
        <div class="wf-dach-row">
          <span class="wf-dach-date">05/2026 – 08/2026</span>
          <div><strong>Supply Chain Praktikum</strong>, Industrie GmbH<br /><span>• KPI-Reporting &amp; SAP-Optimierung (-12%)</span></div>
        </div>
        <div class="wf-sec-title">AUSBILDUNG</div>
        <div class="wf-dach-row">
          <span class="wf-dach-date">09/2025 – 06/2027</span>
          <div><strong>M.Sc. Management</strong>, Grande École (Top 15%)</div>
        </div>
        <div class="wf-dach-row">
          <span class="wf-dach-date">09/2022 – 06/2025</span>
          <div><strong>B.Sc. Economics</strong>, Université Paris</div>
        </div>
        <div class="wf-sec-title">SPRACHEN</div>
        <div class="wf-dach-row">
          <span class="wf-dach-date">${escapeHtml(t("wfDachCefr"))}</span>
          <div>FR (Muttersprache) • EN (C1) • DE (B2)</div>
        </div>
      </div>
    `;
  }

  function updateRailEndFade(rail) {
    if (!rail) return;
    const isAtEnd =
      rail.scrollWidth <= rail.clientWidth + 4 ||
      rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8;
    rail.classList.toggle("is-scrolled-end", isAtEnd);
  }

  function centerActiveChipInRail(rail, activeSelector) {
    if (!rail) return;
    requestAnimationFrame(() => {
      if (rail.scrollWidth > rail.clientWidth + 2) {
        const activeEl = rail.querySelector(activeSelector);
        if (activeEl) {
          const railRect = rail.getBoundingClientRect();
          const activeRect = activeEl.getBoundingClientRect();
          const currentOffsetInRail = activeRect.left - railRect.left + rail.scrollLeft;
          const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
          const targetLeft = Math.min(
            maxScroll,
            Math.max(0, currentOffsetInRail - (rail.clientWidth - activeRect.width) / 2)
          );
          rail.scrollLeft = targetLeft;
        }
      }
      updateRailEndFade(rail);
    });
  }

  if (modelSelectorBar) {
    modelSelectorBar.addEventListener("scroll", () => updateRailEndFade(modelSelectorBar), {
      passive: true,
    });
    window.addEventListener("resize", () => updateRailEndFade(modelSelectorBar), {
      passive: true,
    });
  }

  function renderSelectorBar() {
    if (!modelSelectorBar) return;
    const labelHtml = `<span class="region-shortcuts-label" data-i18n="cvSelectorLabel">${escapeHtml(t("cvSelectorLabel"))}</span>`;
    const chipsHtml = CV_MODELS.map((model) => {
      const loc = model[currentLang] || model.fr;
      const isActive = model.id === activeModelId;
      const prefixHtml = model.chipIcon
        ? `<span class="cv-chip-emoji" aria-hidden="true">${escapeHtml(model.chipIcon)}</span> `
        : getFlagsHtml(model.flags);
      return `
        <button
          type="button"
          class="region-chip cv-model-chip ${isActive ? "is-active" : ""}"
          data-model-id="${escapeHtml(model.id)}"
          aria-pressed="${String(isActive)}"
        >
          [${prefixHtml}${escapeHtml(loc.chipLabel)}]
        </button>
      `;
    }).join("");

    modelSelectorBar.innerHTML = labelHtml + chipsHtml;
    centerActiveChipInRail(modelSelectorBar, ".cv-model-chip.is-active");
  }

  function renderActiveModel({ announce = false } = {}) {
    const { parent, entry: model, subKey } = getActiveEntry();
    const loc = model[currentLang] || model.fr;

    if (cvDocWinTitle) {
      const docSlug = subKey ? `${parent.id}_${subKey}` : parent.id;
      cvDocWinTitle.textContent = `${t("cvDocWinPrefix")}_${docSlug}.doc`;
    }
    if (announce && cvLiveStatus) {
      cvLiveStatus.textContent = `${t("cvLiveAnnounce")} ${loc.title}`;
    }

    let subTabsHtml = "";
    if (parent.subModels) {
      const subBtns = Object.values(parent.subModels)
        .map((sub) => {
          const subLoc = sub[currentLang] || sub.fr;
          const isSubActive = sub.id === subKey;
          return `
            <button
              type="button"
              class="cv-subtab-btn ${isSubActive ? "is-active" : ""}"
              data-sub-model="${escapeHtml(sub.id)}"
              aria-pressed="${String(isSubActive)}"
            >
              [${getFlagsHtml(sub.flags)}${escapeHtml(subLoc.tabLabel)}]
            </button>
          `;
        })
        .join("");

      subTabsHtml = `
        <div class="cv-subtabs-bar" role="group" aria-label="${escapeHtml(t("cvSubTabsAria"))}">
          <span class="cv-subtabs-label">${escapeHtml(t("cvSubTabsLabel"))}</span>
          ${subBtns}
        </div>
      `;
    }

    const specsRowHtml = [
      { label: t("specPhotoLabel"), spec: model.specs.photo },
      { label: t("specAgeLabel"), spec: model.specs.ageDob },
      { label: t("specLengthLabel"), spec: model.specs.length },
      { label: t("specAtsLabel"), spec: model.specs.atsStrictness },
    ]
      .map(
        ({ label, spec }) => `
          <div class="cv-spec-pill ${getSpecStatusClass(spec.status)}" role="listitem">
            <span class="cv-spec-label">${escapeHtml(label)}</span>
            <span class="cv-spec-value">${escapeHtml(spec[currentLang] || spec.fr)}</span>
          </div>
        `
      )
      .join("");

    const mustHaveHtml = loc.mustHave.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    const trapsHtml = loc.frenchTraps.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    const diplomaHtml = loc.diplomaTips.map((item) => `<li>${escapeHtml(item)}</li>`).join("");

    const dualTrack = model.dualTrack || null;
    const isDualTrack = Boolean(dualTrack && dualTrack.isDual);

    let dualTrackBoxHtml = "";
    if (isDualTrack) {
      const l = dualTrack.local;
      const intl = dualTrack.international;
      dualTrackBoxHtml = `
        <section id="dualTrackBox" class="dual-track-box" aria-label="${escapeHtml(t("dualTrackHeading"))}">
          <div class="dual-track-header">
            <h3 class="dual-track-title">${escapeHtml(t("dualTrackHeading"))}</h3>
            <p class="dual-track-tip">${escapeHtml(t("dualTrackTip"))}</p>
          </div>
          <div class="dual-track-grid">
            <article class="dual-track-card dual-track-card-local">
              <div class="dual-track-card-banner">${escapeHtml(l.tag[currentLang] || l.tag.fr)}</div>
              <div class="dual-track-card-body">
                <p class="dual-track-format">${escapeHtml(l.formatName[currentLang] || l.formatName.fr)}</p>
                <p class="dual-track-meta"><strong>${escapeHtml(t("dualCompaniesLabel"))}</strong> ${escapeHtml(l.companies[currentLang] || l.companies.fr)}</p>
                <p class="dual-track-meta"><strong>${escapeHtml(t("dualCueLabel"))}</strong> ${escapeHtml(l.keyCue[currentLang] || l.keyCue.fr)}</p>
                <a
                  href="${escapeHtml(l.fileUrl)}"
                  class="btn btn-secondary btn-block cv-action-btn dual-track-cta"
                  data-download-model="${escapeHtml(model.id)}-dual-local"
                  download
                >
                  ${escapeHtml(t("dualDownloadLocalBtn"))}
                </a>
              </div>
            </article>
            <article class="dual-track-card dual-track-card-intl">
              <div class="dual-track-card-banner">${escapeHtml(intl.tag[currentLang] || intl.tag.fr)}</div>
              <div class="dual-track-card-body">
                <p class="dual-track-format">${escapeHtml(intl.standardName[currentLang] || intl.standardName.fr)}</p>
                <p class="dual-track-meta"><strong>${escapeHtml(t("dualCompaniesLabel"))}</strong> ${escapeHtml(intl.companies[currentLang] || intl.companies.fr)}</p>
                <p class="dual-track-meta"><strong>${escapeHtml(t("dualCueLabel"))}</strong> ${escapeHtml(intl.keyCue[currentLang] || intl.keyCue.fr)}</p>
                <a
                  href="${escapeHtml(intl.fileUrl)}"
                  class="btn btn-primary btn-block cv-action-btn dual-track-cta"
                  data-download-model="${escapeHtml(model.id)}-dual-intl"
                  download
                >
                  ${escapeHtml(t("dualDownloadIntlBtn"))}
                </a>
              </div>
            </article>
          </div>
        </section>
      `;
    } else if (dualTrack && dualTrack.note) {
      dualTrackBoxHtml = `
        <div id="dualTrackBox" class="dual-track-box dual-track-single" role="note">
          <span class="dual-single-badge">${escapeHtml(t("singleTrackBadge"))}</span>
          <span class="dual-single-text">${escapeHtml(dualTrack.note[currentLang] || dualTrack.note.fr)}</span>
        </div>
      `;
    }

    const dualPillHtml = isDualTrack
      ? `<span class="dual-badge-pill">${escapeHtml(t("dualBadgePill"))}</span>`
      : "";

    let templateBtnHtml = "";
    let templateAltBtnHtml = "";
    if (!isDualTrack) {
      templateBtnHtml = model.templateUrl
        ? `<a href="${escapeHtml(model.templateUrl)}" class="btn btn-primary btn-block cv-action-btn" data-download-model="${escapeHtml(model.id)}" download>${escapeHtml(t("downloadDocxBtn"))}</a>`
        : `<button type="button" class="btn btn-secondary btn-block cv-btn-disabled" disabled>${escapeHtml(t("downloadSoonBtn"))}</button>`;
      templateAltBtnHtml = model.templateAltUrl
        ? `<a href="${escapeHtml(model.templateAltUrl)}" class="btn btn-secondary btn-block cv-action-btn cv-alt-download-btn" data-download-model="${escapeHtml(model.id)}-alt" download>${escapeHtml(t(model.templateAltLabelKey || "downloadAltDocxBtn"))}</a>`
        : "";
    }

    const skeletonPreviewHtml = loc.skeletonText
      ? `
        <details class="cv-skeleton-preview">
          <summary class="cv-skeleton-summary">${escapeHtml(t("previewSkeletonToggle"))}</summary>
          <pre class="cv-skeleton-pre">${escapeHtml(loc.skeletonText)}</pre>
        </details>
      `
      : "";

    if (cvModelContent) {
      cvModelContent.innerHTML = `
        ${subTabsHtml}

        <div class="cv-model-header">
          <div class="cv-model-title-row">
            <h2 class="cv-model-title">${getFlagsHtml(model.flags)}${escapeHtml(loc.title)}</h2>
            <div class="cv-model-badges">
              <span class="domain-pill">${escapeHtml(loc.badge)}</span>
              ${dualPillHtml}
            </div>
          </div>
          <p class="cv-model-summary">${escapeHtml(loc.summary)}</p>
        </div>

        ${dualTrackBoxHtml}

        <div class="cv-model-columns">
          <!-- Colonne gauche : règles, pièges FR et équivalences -->
          <div class="cv-col-rules">
            <div class="cv-specs-grid" role="list">
              ${specsRowHtml}
            </div>

            <section class="cv-info-block cv-block-must">
              <h3>${escapeHtml(t("sectionMustHave"))}</h3>
              <ul>${mustHaveHtml}</ul>
            </section>

            <section class="cv-info-block cv-block-traps">
              <h3>${escapeHtml(t("sectionFrenchTraps"))}</h3>
              <ul>${trapsHtml}</ul>
            </section>

            <section class="cv-info-block cv-block-diplomas">
              <h3>${escapeHtml(t("sectionDiplomaTips"))}</h3>
              <ul>${diplomaHtml}</ul>
            </section>
          </div>

          <!-- Colonne droite : aperçu visuel wireframe + actions copie / téléchargement -->
          <aside class="cv-col-preview">
            <div class="cv-preview-frame">
              <div class="cv-preview-caption">${escapeHtml(t("previewCaption"))}</div>
              ${renderWireframeHtml(model)}
            </div>

            <div class="cv-actions-stack">
              ${templateBtnHtml}
              ${templateAltBtnHtml}
              ${skeletonPreviewHtml}
              <button type="button" id="copySkeletonBtn" class="btn btn-secondary btn-block cv-action-btn">
                ${escapeHtml(t("copySkeletonBtn"))}
              </button>
              <a href="${escapeHtml(getOffersReturnHref())}" class="btn btn-secondary btn-block cv-action-btn cv-back-link">
                ${escapeHtml(t("backToOffersBtn"))}
              </a>
            </div>
          </aside>
        </div>
      `;

      const copyBtn = document.getElementById("copySkeletonBtn");
      if (copyBtn) {
        copyBtn.addEventListener("click", () => copySkeletonText(model, copyBtn));
      }

      cvModelContent.querySelectorAll("button[data-sub-model]").forEach((subBtn) => {
        subBtn.addEventListener("click", () => {
          const nextSub = subBtn.dataset.subModel;
          if (!nextSub || nextSub === activeSubModelId) return;
          activeSubModelId = nextSub;
          clearTimeout(copyResetTimer);
          renderActiveModel({ announce: true });
          updateBrowserUrl(true);
          if (typeof window.clarity === "function") {
            window.clarity("set", "selected_cv_model", `${activeModelId}_${activeSubModelId}`);
          }
        });
      });

      cvModelContent.querySelectorAll("a[data-download-model]").forEach((link) => {
        link.addEventListener("click", () => {
          if (typeof window.clarity === "function") {
            window.clarity("set", "downloaded_cv_template", link.dataset.downloadModel || model.id);
            window.clarity("event", "download_cv_template");
          }
        });
      });

      const subTabsRail = cvModelContent.querySelector(".cv-subtabs-bar");
      if (subTabsRail) {
        subTabsRail.addEventListener("scroll", () => updateRailEndFade(subTabsRail), {
          passive: true,
        });
        centerActiveChipInRail(subTabsRail, ".cv-subtab-btn.is-active");
      }
    }
  }

  async function copySkeletonText(model, btn) {
    const loc = model[currentLang] || model.fr;
    const textToCopy = loc.skeletonText || "";
    if (!textToCopy) return;

    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(textToCopy);
        copied = true;
      } catch (_) {
        copied = false;
      }
    }

    if (!copied) {
      const ta = document.createElement("textarea");
      ta.value = textToCopy;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        copied = true;
      } catch (_) {
        copied = false;
      }
      document.body.removeChild(ta);
    }

    if (copied && btn) {
      clearTimeout(copyResetTimer);
      btn.textContent = t("copySkeletonDone");
      btn.classList.add("is-copied");
      if (typeof window.clarity === "function") {
        window.clarity("set", "copied_cv_model", model.id);
        window.clarity("event", "copy_cv_skeleton");
      }
      copyResetTimer = setTimeout(() => {
        btn.textContent = t("copySkeletonBtn");
        btn.classList.remove("is-copied");
      }, 2200);
    }
  }

  function updateModalDomainLabels() {
    if (!modalDomainSelect) return;
    const currentVal = modalDomainSelect.value;
    Array.from(modalDomainSelect.options).forEach((opt) => {
      if (!opt.value) return;
      if (currentLang === "en") {
        opt.textContent = DOMAIN_EN_MAP[opt.value] || opt.value;
      } else {
        opt.textContent = opt.value === "Informatique" ? "Informatique & Tech" : opt.value;
      }
    });
    modalDomainSelect.value = currentVal;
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

    updateModalDomainLabels();
    document.querySelectorAll(".form-feedback[data-feedback-key]").forEach((el) => {
      el.textContent = t(el.dataset.feedbackKey);
    });
    renderSelectorBar();
    renderActiveModel();
  }

  // --- Événements sélection modèle & langue ---
  if (modelSelectorBar) {
    modelSelectorBar.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-model-id]");
      if (!btn) return;
      const nextId = btn.dataset.modelId;
      if (!nextId || nextId === activeModelId) return;
      activeModelId = nextId;
      const nextModel = CV_MODELS.find((m) => m.id === activeModelId);
      activeSubModelId = nextModel && nextModel.subModels ? nextModel.defaultSubModel : null;
      clearTimeout(copyResetTimer);
      renderSelectorBar();
      renderActiveModel({ announce: true });
      updateBrowserUrl(true);
      if (typeof window.clarity === "function") {
        window.clarity(
          "set",
          "selected_cv_model",
          activeSubModelId ? `${activeModelId}_${activeSubModelId}` : activeModelId
        );
      }
    });
  }

  if (langToggleBtn) {
    langToggleBtn.addEventListener("click", () => {
      setLanguage(currentLang === "fr" ? "en" : "fr");
    });
  }

  // --- Modale "Alertes Email" accessible avec focus trap ---
  function openModal() {
    if (!alertModal) return;
    lastFocusedElement = document.activeElement;
    alertModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (modalEmailInput) {
      setTimeout(() => modalEmailInput.focus(), 50);
    }
  }

  function closeModal() {
    if (!alertModal) return;
    alertModal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  if (openModalBtn) openModalBtn.addEventListener("click", openModal);
  if (footerOpenModalBtn) footerOpenModalBtn.addEventListener("click", openModal);
  if (closeModalBtn) closeModalBtn.addEventListener("click", closeModal);

  if (alertModal) {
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
  }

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

  // --- Envoi AJAX Formspree sur la modale ---
  document.querySelectorAll(".lead-form").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const actionUrl = form.getAttribute("action") || "";
      const formData = new FormData(form);
      formData.append("langue_site", currentLang);
      formData.append("modele_cv_actif", activeModelId);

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
      } catch (_) {
        showFormFeedback(form, "formErrorNetwork", true);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitI18nKey ? t(submitI18nKey) : submitBtn.textContent;
        }
      }
    });
  });

  // Initialisation
  syncStaticReturnLinks();
  setLanguage(currentLang);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      centerActiveChipInRail(modelSelectorBar, ".cv-model-chip.is-active");
      const subTabsRail = cvModelContent
        ? cvModelContent.querySelector(".cv-subtabs-bar")
        : null;
      if (subTabsRail) {
        centerActiveChipInRail(subTabsRail, ".cv-subtab-btn.is-active");
      }
    });
  }

  if (hasInitialModelParam && cvDocSection) {
    requestAnimationFrame(() => {
      cvDocSection.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
    });
  }
});
