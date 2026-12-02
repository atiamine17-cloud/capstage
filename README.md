# CapStage.OS — Agrégateur de stages à l'étranger (FR / EN)

Site statique **100 % gratuit** destiné aux étudiants cherchant un stage à l'étranger sans passer par des agences payantes, avec mise à jour automatique quotidienne via **Python + GitHub Actions**.

---

## Architecture du projet

```text
├── index.html                      # Interface bilingue FR / EN (Rétro OS / Win95 & Y2K)
├── style.css                       # Feuille de style responsive mobile-first
├── script.js                       # Recherche temps réel, filtres, i18n, modale & Formspree
├── offres.json                     # Base d'offres lue par le site (générée automatiquement)
├── requirements.txt                # Dépendance Python du robot (requests)
├── scripts/
│   ├── companies.json              # Liste des entreprises suivies (Greenhouse, Lever, Ashby)
│   ├── offres_manuelles.json       # Tes pépites ajoutées à la main (jamais écrasées !)
│   └── update_offers.py            # Robot de collecte, filtrage hors FR & normalisation JSON
└── .github/
    └── workflows/
        └── update-offers.yml       # Cron quotidien GitHub Actions (06h00 UTC) + bouton manuel
```

---

## Comment fonctionne l'automatisation à 0 € ?

1. **Chaque matin à 06h00 UTC** (7h/8h heure de Paris), GitHub Actions lance `python scripts/update_offers.py`.
2. Le script interroge les API publiques officielles **Greenhouse**, **Lever** et **Ashby** des entreprises listées dans `scripts/companies.json`.
3. Il ne conserve que les **vrais stages** (`intern`, `internship`, `stage`, `working student`, `co-op`...) situés **en dehors de la France**.
4. Il déduit automatiquement le pays en français, le drapeau, la ville, le domaine, la durée (`2-3 mois` / `4-6 mois`), la rémunération éventuelle et les badges (`Convention FR OK`, `Visa facilité`, `Télétravail partiel`).
5. Il fusionne en priorité tes offres de `scripts/offres_manuelles.json`, écrit `offres.json`, puis GitHub Actions commit/push automatiquement la mise à jour sur GitHub Pages.

---

## Guide rapide de personnalisation

### 1. Ajouter une offre trouvée à la main
Ajoute-la dans **`scripts/offres_manuelles.json`** (et **pas** directement dans `offres.json`, sinon le prochain passage du robot la remplacerait). Elle apparaîtra toujours en tête de liste.

### 2. Ajouter ou retirer des entreprises à scraper
Modifie simplement **`scripts/companies.json`** :
```json
{ "name": "Stripe", "ats": "greenhouse", "slug": "stripe" }
```
- **Greenhouse** : le `slug` vient de `boards.greenhouse.io/<slug>`
- **Lever** : le `slug` vient de `jobs.lever.co/<slug>`
- **Ashby** : le `slug` vient de `jobs.ashbyhq.com/<slug>`

### 3. Tester le script en local
```bash
pip install -r requirements.txt
python scripts/update_offers.py
```

### 4. Activer sur GitHub Pages
1. Pousse ce dépôt sur GitHub (dépôt public = GitHub Pages + GitHub Actions 100 % gratuits).
2. Dans **Settings → Pages**, sélectionne **Deploy from a branch** (`main` / `/ (root)`).
3. Dans l'onglet **Actions → Update Internship Offers**, clique sur **Run workflow** pour déclencher immédiatement ta première collecte réelle !
4. N'oublie pas de remplacer `TON_ID_FORMSPREE` dans `index.html` par ton vrai identifiant Formspree.

### 5. Versionnage du site
Pense à incrémenter de `+0.1` l'indicateur de version `#appVersion` (`BUILD : v1.3` → `v1.4`, etc.) dans le footer de `index.html` à chaque modification apportée au site.
