#!/usr/bin/env python3
"""
CapStage — Automatisation quotidienne des offres de stages à l'étranger
Interroge gratuitement les API publiques Greenhouse, Lever, Ashby et SmartRecruiters,
filtre les stages hors de France (avec couverture renforcée Asie & Afrique),
normalise chaque offre au format exact attendu par le front-end (incluant "region"),
et fusionne avec scripts/offres_manuelles.json.

Usage local :
    pip install -r requirements.txt
    python scripts/update_offers.py
"""

from __future__ import annotations

import html
import json
import os
import re
import sys
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import requests

# =============================================================================
# CONFIGURATION GÉNÉRALE
# =============================================================================

ROOT_DIR = Path(__file__).resolve().parent.parent
COMPANIES_PATH = ROOT_DIR / "scripts" / "companies.json"
MANUAL_OFFERS_PATH = ROOT_DIR / "scripts" / "offres_manuelles.json"
OUTPUT_OFFERS_PATH = ROOT_DIR / "offres.json"

REQUEST_TIMEOUT_SEC = 15
ATS_NEW_TIMEOUT_SEC = 10
# Limite par entreprise pour garder une sélection variée (priorisant Asie & Afrique)
MAX_OFFERS_PER_COMPANY = 15
MIN_TOTAL_OFFERS_SAFEGUARD = 5

HEADERS = {
    "User-Agent": "CapStageBot/1.0 (+https://github.com; student internship aggregator)",
    "Accept": "application/json",
}

LINKCHECK_TIMEOUT_SEC = 6
LINKCHECK_MAX_WORKERS = 15
LINKCHECK_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
}

# Détecte les redirections explicites vers une page d'erreur (sans faux positifs sur un ID numérique contenant "404")
DEAD_URL_PATH_RE = re.compile(
    r"(?:^|[/\-_])(404|not[-_]?found|job[-_]?closed|error[-_]?404)(?:$|[/\-_.])",
    re.IGNORECASE,
)

# Configuration Adzuna (API gratuite PME / Startups — rafraîchissement lundi/jeudi + cache 7j/7)
ADZUNA_COUNTRIES: list[str] = ["gb", "us", "de", "au", "za"]
ADZUNA_RESULTS_PER_PAGE = 50
ADZUNA_SLEEP_SEC = 13

ADZUNA_INTERN_TITLE_RE = re.compile(
    r"\b(intern|interns|internship|internships|stage|stagiaire)\b",
    re.IGNORECASE,
)

# =============================================================================
# MOTS-CLÉS DE FILTRAGE STAGE (TITRE & CONTRAT)
# =============================================================================

# Termes de stage non ambigus (toutes langues hors mot isolé "stage", sensible à l'anglais)
# Note : les termes CJK/Hangul (インターン, 인턴, 实习生, 实习) sont placés hors \b...\b car les caractères adjacents sont aussi \w en Unicode.
UNAMBIGUOUS_INTERN_RE = re.compile(
    r"(?:\b("
    r"intern|interns|internship|internships|"
    r"stagiaire|pfe|stage\s+pfe|projet\s+de\s+fin\s+d['’]?\s*[eé]tudes|"
    r"co-op|coop|"
    r"working\s+student|werkstudent|werkstudentin|praktikum|praktikant(?:in)?|pflichtpraktikum|"
    r"student\s+worker|student\s+intern|graduate\s+intern|"
    r"vacationer|vacation\s+student|vacation\s+work|learnership|summer\s+clerk(?:ship)?|student\s+placement|"
    r"becario|becaria|prácticas|practicas|estágio|estagio|tirocinio|tirocinante|afstudeerstage|meewerkstage"
    r")\b|インターン|인턴|实习生|实习)",
    re.IGNORECASE,
)

# Doit contenir un vrai terme de stage (avec limites de mots \b sur l'alphabet latin pour exclure "Internal" ou "International")
INTERN_TITLE_POSITIVE_RE = re.compile(
    r"(?:\b("
    r"intern|interns|internship|internships|"
    r"stage|stagiaire|pfe|stage\s+pfe|projet\s+de\s+fin\s+d['’]?\s*[eé]tudes|"
    r"co-op|coop|"
    r"working\s+student|werkstudent|werkstudentin|praktikum|praktikant(?:in)?|pflichtpraktikum|"
    r"student\s+worker|student\s+intern|graduate\s+intern|"
    r"vacationer|vacation\s+student|vacation\s+work|learnership|summer\s+clerk(?:ship)?|student\s+placement|"
    r"becario|becaria|prácticas|practicas|estágio|estagio|tirocinio|tirocinante|afstudeerstage|meewerkstage"
    r")\b|インターン|인턴|实习生|实习)",
    re.IGNORECASE,
)

# Faux positifs anglais contenant le mot "stage" (stade de startup, régie, etc.)
ENGLISH_FALSE_STAGE_RE = re.compile(
    r"\b(early|late|seed|growth|series|venture|clinical|pre[\s-]?clinical|commercial|multi|next|first|second|third|initial|final|on|off|back|center|centre|main|sound|landing|deal|sales|pipeline|single|dual|two|three)[\s-]+stage\b"
    r"|\bstage\s+(manager|management|director|technician|hand|crew|door|coach|lighting|design|designer|craft|gate|[0-9]+|[ivx]+)\b",
    re.IGNORECASE,
)

# Marqueurs FR/NL confirmant que "stage" désigne bien un stage étudiant
FRENCH_OR_DUTCH_STAGE_RE = re.compile(
    r"^\s*(?:\[[^\]]+\]\s*|\([^\)]+\)\s*)*(?:offre\s+de\s+)?stage\b"
    r"|\boffre\s+de\s+stage\b"
    r"|\bstage\s+(de|d['’]|en|pfe|fin\s+d['’]|ingénieur|assistant|chargé|développeur|data|ia|ai|cyber|conseil|rh|ressources|marketing|finance|audit|juridique|commercial|communication|logistique|supply|achats|qualité|production|études|recherche|été|rémunéré|non\s+rémunéré|[3-6]\s*mois|h/f|f/h|m/f|f/m)\b"
    r"|\b(hbo|wo|mbo)[\s-]*stage\b"
    r"|\bstage[\s(-]+(hbo|wo|mbo|opdracht)\b"
    r"|[-–—:/(\[]\s*stage\b",
    re.IGNORECASE,
)

# Exclut les postes CDI encadrant des stagiaires, les profils seniors et les contrats hors stage
INTERN_TITLE_NEGATIVE_RE = re.compile(
    r"(?:"
    r"\b("
    r"intern(?:ship)?s?\s+(?:program\s+manager|manager|coordinator|recruiter|recruiting|talent|partner|lead|leader|supervisor|advisor|adviser|specialist|director|head)|"
    r"(?:campus|university|early\s+careers?|early\s+talent|student|stagiaires?)\s+(?:program\s+manager|manager|coordinator|recruiter|recruiting|talent|partner|lead|leader|supervisor|advisor|adviser|specialist|director|head)|"
    r"recruiter|recruiting|coordinator,\s*university|"
    r"senior|sr\.?|staff|principal|director|vp|vice\s+president|head\s+of|chief|team\s+lead|tech\s+lead|lead\s+engineer|lead\s+developer|engineer\s+ii|engineer\s+iii|specialist\s+ii|"
    r"alternance|alternant|alternante|apprentissage|apprenti|apprentie|apprentice|apprenticeship|contrat\s+pro|contrat\s+de\s+professionnalisation|"
    r"cdd|freelance|independent\s+contractor|contractor|festanstellung|unbefristet|permanent\s+role|permanent\s+position|permanent\s+contract|v\.?i\.?e\.?|"
    r"veterinary|nursing|post[\s-]?doc(?:toral)?|"
    r"(?:vet|nurse|pharmacist|pharmacy|dental|medical|surgical|clinical|psychiatric)\s+(?:[a-z]+\s+)?intern(?:ship)?s?"
    r")\b"
    r"|\b(?:adviser|advisor|coordinator|manager|officer|specialist)\s*[\(\-–,:]\s*internships?\b"
    r")",
    re.IGNORECASE,
)

# Pour compatibilité rétroactive éventuelle
SENIOR_FALSE_INTERN_RE = INTERN_TITLE_NEGATIVE_RE

# =============================================================================
# GÉOGRAPHIE : PAYS, RÉGIONS, CODES ISO-2, VILLES (ASIE, AFRIQUE, MONDE)
# =============================================================================

FRANCE_LOCATIONS_RE = re.compile(
    r"\b("
    r"france|paris|lyon|marseille|toulouse|bordeaux|nantes|lille|"
    r"strasbourg|montpellier|rennes|grenoble|nice|sophia[\s-]antipolis|"
    r"neuilly|boulogne[\s-]billancourt|levallois|courbevoie|la\s+défense|la\s+defense|"
    r"aix[\s-]en[\s-]provence|puteaux|issy[\s-]les[\s-]moulineaux|saint[\s-]ouen|massy"
    r")\b",
    re.IGNORECASE,
)

COUNTRY_FLAGS: dict[str, str] = {
    # Asie
    "Chine": "🇨🇳",
    "Japon": "🇯🇵",
    "Corée du Sud": "🇰🇷",
    "Vietnam": "🇻🇳",
    "Thaïlande": "🇹🇭",
    "Singapour": "🇸🇬",
    "Taïwan": "🇹🇼",
    "Hong Kong": "🇭🇰",
    "Indonésie": "🇮🇩",
    "Malaisie": "🇲🇾",
    "Philippines": "🇵🇭",
    "Inde": "🇮🇳",
    "Cambodge": "🇰🇭",
    "Sri Lanka": "🇱🇰",
    # Moyen-Orient
    "Émirats arabes unis": "🇦🇪",
    "Arabie saoudite": "🇸🇦",
    "Qatar": "🇶🇦",
    # Afrique
    "Maroc": "🇲🇦",
    "Afrique du Sud": "🇿🇦",
    "Sénégal": "🇸🇳",
    "Côte d'Ivoire": "🇨🇮",
    "Kenya": "🇰🇪",
    "Nigeria": "🇳🇬",
    "Égypte": "🇪🇬",
    "Tunisie": "🇹🇳",
    "Ghana": "🇬🇭",
    "Rwanda": "🇷🇼",
    "Maurice": "🇲🇺",
    "Ouganda": "🇺🇬",
    "Tanzanie": "🇹🇿",
    "Cameroun": "🇨🇲",
    "Algérie": "🇩🇿",
    "Bénin": "🇧🇯",
    "Togo": "🇹🇬",
    "Mali": "🇲🇱",
    "Burkina Faso": "🇧🇫",
    "Éthiopie": "🇪🇹",
    "Zambie": "🇿🇲",
    "RD Congo": "🇨🇩",
    "Botswana": "🇧🇼",
    "Namibie": "🇳🇦",
    "Mozambique": "🇲🇿",
    "Angola": "🇦🇴",
    "Zimbabwe": "🇿🇼",
    # Europe
    "Royaume-Uni": "🇬🇧",
    "Espagne": "🇪🇸",
    "Allemagne": "🇩🇪",
    "Pays-Bas": "🇳🇱",
    "Irlande": "🇮🇪",
    "Suisse": "🇨🇭",
    "Belgique": "🇧🇪",
    "Italie": "🇮🇹",
    "Portugal": "🇵🇹",
    "Suède": "🇸🇪",
    "Danemark": "🇩🇰",
    "Pologne": "🇵🇱",
    "Luxembourg": "🇱🇺",
    "Autriche": "🇦🇹",
    "Finlande": "🇫🇮",
    "Norvège": "🇳🇴",
    "République tchèque": "🇨🇿",
    "Roumanie": "🇷🇴",
    "Hongrie": "🇭🇺",
    "Grèce": "🇬🇷",
    "Bulgarie": "🇧🇬",
    # Amérique du Nord
    "États-Unis": "🇺🇸",
    "Canada": "🇨🇦",
    # Amérique Latine
    "Mexique": "🇲🇽",
    "Brésil": "🇧🇷",
    "Argentine": "🇦🇷",
    "Colombie": "🇨🇴",
    "Chili": "🇨🇱",
    # Océanie
    "Australie": "🇦🇺",
    "Nouvelle-Zélande": "🇳🇿",
}

COUNTRY_REGIONS: dict[str, str] = {
    # Asie
    "Chine": "Asie",
    "Japon": "Asie",
    "Corée du Sud": "Asie",
    "Vietnam": "Asie",
    "Thaïlande": "Asie",
    "Singapour": "Asie",
    "Taïwan": "Asie",
    "Hong Kong": "Asie",
    "Indonésie": "Asie",
    "Malaisie": "Asie",
    "Philippines": "Asie",
    "Inde": "Asie",
    "Cambodge": "Asie",
    "Sri Lanka": "Asie",
    # Moyen-Orient
    "Émirats arabes unis": "Moyen-Orient",
    "Arabie saoudite": "Moyen-Orient",
    "Qatar": "Moyen-Orient",
    # Afrique
    "Maroc": "Afrique",
    "Afrique du Sud": "Afrique",
    "Sénégal": "Afrique",
    "Côte d'Ivoire": "Afrique",
    "Kenya": "Afrique",
    "Nigeria": "Afrique",
    "Égypte": "Afrique",
    "Tunisie": "Afrique",
    "Ghana": "Afrique",
    "Rwanda": "Afrique",
    "Maurice": "Afrique",
    "Ouganda": "Afrique",
    "Tanzanie": "Afrique",
    "Cameroun": "Afrique",
    "Algérie": "Afrique",
    "Bénin": "Afrique",
    "Togo": "Afrique",
    "Mali": "Afrique",
    "Burkina Faso": "Afrique",
    "Éthiopie": "Afrique",
    "Zambie": "Afrique",
    "RD Congo": "Afrique",
    "Botswana": "Afrique",
    "Namibie": "Afrique",
    "Mozambique": "Afrique",
    "Angola": "Afrique",
    "Zimbabwe": "Afrique",
    # Europe
    "Royaume-Uni": "Europe",
    "Espagne": "Europe",
    "Allemagne": "Europe",
    "Pays-Bas": "Europe",
    "Irlande": "Europe",
    "Suisse": "Europe",
    "Belgique": "Europe",
    "Italie": "Europe",
    "Portugal": "Europe",
    "Suède": "Europe",
    "Danemark": "Europe",
    "Pologne": "Europe",
    "Luxembourg": "Europe",
    "Autriche": "Europe",
    "Finlande": "Europe",
    "Norvège": "Europe",
    "République tchèque": "Europe",
    "Roumanie": "Europe",
    "Hongrie": "Europe",
    "Grèce": "Europe",
    "Bulgarie": "Europe",
    # Amérique du Nord
    "États-Unis": "Amérique du Nord",
    "Canada": "Amérique du Nord",
    # Amérique Latine
    "Mexique": "Amérique Latine",
    "Brésil": "Amérique Latine",
    "Argentine": "Amérique Latine",
    "Colombie": "Amérique Latine",
    "Chili": "Amérique Latine",
    # Océanie
    "Australie": "Océanie",
    "Nouvelle-Zélande": "Océanie",
}

# Codes ISO 3166-1 alpha-2 (utilisés notamment par SmartRecruiters) -> Pays FR
ISO_COUNTRY_MAP: dict[str, str] = {
    # Asie
    "cn": "Chine",
    "jp": "Japon",
    "kr": "Corée du Sud",
    "vn": "Vietnam",
    "th": "Thaïlande",
    "sg": "Singapour",
    "tw": "Taïwan",
    "hk": "Hong Kong",
    "id": "Indonésie",
    "my": "Malaisie",
    "ph": "Philippines",
    "in": "Inde",
    "kh": "Cambodge",
    "lk": "Sri Lanka",
    # Moyen-Orient
    "ae": "Émirats arabes unis",
    "sa": "Arabie saoudite",
    "qa": "Qatar",
    # Afrique
    "ma": "Maroc",
    "za": "Afrique du Sud",
    "sn": "Sénégal",
    "ci": "Côte d'Ivoire",
    "ke": "Kenya",
    "ng": "Nigeria",
    "eg": "Égypte",
    "tn": "Tunisie",
    "gh": "Ghana",
    "rw": "Rwanda",
    "mu": "Maurice",
    "ug": "Ouganda",
    "tz": "Tanzanie",
    "cm": "Cameroun",
    "dz": "Algérie",
    "bj": "Bénin",
    "tg": "Togo",
    "ml": "Mali",
    "bf": "Burkina Faso",
    "et": "Éthiopie",
    "zm": "Zambie",
    "cd": "RD Congo",
    "bw": "Botswana",
    "na": "Namibie",
    "mz": "Mozambique",
    "ao": "Angola",
    "zw": "Zimbabwe",
    # Europe (hors FR)
    "gb": "Royaume-Uni",
    "uk": "Royaume-Uni",
    "es": "Espagne",
    "de": "Allemagne",
    "nl": "Pays-Bas",
    "ie": "Irlande",
    "ch": "Suisse",
    "be": "Belgique",
    "it": "Italie",
    "pt": "Portugal",
    "se": "Suède",
    "dk": "Danemark",
    "pl": "Pologne",
    "lu": "Luxembourg",
    "at": "Autriche",
    "fi": "Finlande",
    "no": "Norvège",
    "cz": "République tchèque",
    "ro": "Roumanie",
    "hu": "Hongrie",
    "gr": "Grèce",
    "bg": "Bulgarie",
    # Amériques & Océanie
    "us": "États-Unis",
    "ca": "Canada",
    "mx": "Mexique",
    "br": "Brésil",
    "ar": "Argentine",
    "co": "Colombie",
    "cl": "Chili",
    "au": "Australie",
    "nz": "Nouvelle-Zélande",
}

# Pays où les conventions de stage françaises (UE/EEE/Suisse + Afrique francophone) sont couramment acceptées
CONVENTION_FRIENDLY_COUNTRIES = {
    "Espagne",
    "Allemagne",
    "Pays-Bas",
    "Irlande",
    "Belgique",
    "Italie",
    "Portugal",
    "Suède",
    "Danemark",
    "Pologne",
    "Luxembourg",
    "Autriche",
    "Finlande",
    "Norvège",
    "République tchèque",
    "Roumanie",
    "Hongrie",
    "Grèce",
    "Bulgarie",
    "Suisse",
    "Maroc",
    "Tunisie",
    "Algérie",
    "Sénégal",
    "Côte d'Ivoire",
}

# Villes connues -> (Ville normalisée FR, Pays FR)
KNOWN_CITIES: list[tuple[re.Pattern[str], str, str]] = [
    # --- ASIE ---
    # Chine
    (re.compile(r"\bshanghai\b|上海", re.I), "Shanghai", "Chine"),
    (re.compile(r"\bbeijing\b|\bpékin\b|\bpekin\b|北京", re.I), "Pékin", "Chine"),
    (re.compile(r"\bshenzhen\b|深圳", re.I), "Shenzhen", "Chine"),
    (re.compile(r"\bguangzhou\b|\bcanton\b|广州", re.I), "Guangzhou", "Chine"),
    (re.compile(r"\bhangzhou\b|杭州", re.I), "Hangzhou", "Chine"),
    (re.compile(r"\bchengdu\b|成都", re.I), "Chengdu", "Chine"),
    (re.compile(r"\bqingdao\b|青岛", re.I), "Qingdao", "Chine"),
    (re.compile(r"\bsuzhou\b|苏州", re.I), "Suzhou", "Chine"),
    (re.compile(r"\bnanjing\b|南京", re.I), "Nanjing", "Chine"),
    (re.compile(r"\btianjin\b|天津", re.I), "Tianjin", "Chine"),
    (re.compile(r"\bwuhan\b|武汉", re.I), "Wuhan", "Chine"),
    (re.compile(r"\bchongqing\b|重庆", re.I), "Chongqing", "Chine"),
    (re.compile(r"\bxi['’]?an\b|西安", re.I), "Xi'an", "Chine"),
    (re.compile(r"\bxiamen\b|厦门", re.I), "Xiamen", "Chine"),
    (re.compile(r"\bdalian\b|大连", re.I), "Dalian", "Chine"),
    (re.compile(r"\bwuxi\b|无锡", re.I), "Wuxi", "Chine"),
    (re.compile(r"\bningbo\b|宁波", re.I), "Ningbo", "Chine"),
    (re.compile(r"\bhefei\b|合肥", re.I), "Hefei", "Chine"),
    # Japon
    (re.compile(r"\btokyo\b|\bshibuya\b|\bminato(?:-ku)?\b|\broppongi\b|\bshinjuku\b|\bchiyoda(?:-ku)?\b|\bshinagawa\b|\bmeguro\b|東京|渋谷|港区|六本木|新宿", re.I), "Tokyo", "Japon"),
    (re.compile(r"\bosaka\b|大阪", re.I), "Osaka", "Japon"),
    (re.compile(r"\bkyoto\b|京都", re.I), "Kyoto", "Japon"),
    (re.compile(r"\byokohama\b|\bkanagawa\b|横浜|神奈川", re.I), "Yokohama", "Japon"),
    (re.compile(r"\bfukuoka\b|福岡", re.I), "Fukuoka", "Japon"),
    (re.compile(r"\bsapporo\b|札幌", re.I), "Sapporo", "Japon"),
    (re.compile(r"\bnagoya\b|名古屋", re.I), "Nagoya", "Japon"),
    # Corée du Sud
    (re.compile(r"\bseoul\b|\bséoul\b|\bgangnam(?:-gu)?\b|서울|강남", re.I), "Séoul", "Corée du Sud"),
    (re.compile(r"\bpangyo\b|판교", re.I), "Pangyo", "Corée du Sud"),
    (re.compile(r"\bseongnam\b|성남", re.I), "Seongnam", "Corée du Sud"),
    (re.compile(r"\bbusan\b|부산", re.I), "Busan", "Corée du Sud"),
    (re.compile(r"\bincheon\b|인천", re.I), "Incheon", "Corée du Sud"),
    (re.compile(r"\bdaejeon\b|대전", re.I), "Daejeon", "Corée du Sud"),
    # Vietnam
    (re.compile(r"\bho\s+chi\s+minh\b|\bhcmc\b|\bsaigon\b", re.I), "Hô Chi Minh-Ville", "Vietnam"),
    (re.compile(r"\bhanoi\b|\bhanoï\b|\bha\s+noi\b", re.I), "Hanoï", "Vietnam"),
    (re.compile(r"\bda\s+nang\b|\bdanang\b", re.I), "Da Nang", "Vietnam"),
    # Thaïlande
    (re.compile(r"\bbangkok\b", re.I), "Bangkok", "Thaïlande"),
    (re.compile(r"\bchiang\s+mai\b", re.I), "Chiang Mai", "Thaïlande"),
    (re.compile(r"\bchonburi\b|\brayong\b", re.I), "Chonburi", "Thaïlande"),
    # Singapour, Taïwan, Hong Kong
    (re.compile(r"\bsingapore\b|\bsingapour\b", re.I), "Singapour", "Singapour"),
    (re.compile(r"\btaipei\b", re.I), "Taipei", "Taïwan"),
    (re.compile(r"\bhsinchu\b", re.I), "Hsinchu", "Taïwan"),
    (re.compile(r"\bhong\s+kong\b|\bkowloon\b", re.I), "Hong Kong", "Hong Kong"),
    # Indonésie, Malaisie, Philippines
    (re.compile(r"\bjakarta\b", re.I), "Jakarta", "Indonésie"),
    (re.compile(r"\bbali\b|\bdenpasar\b", re.I), "Bali", "Indonésie"),
    (re.compile(r"\byogyakarta\b", re.I), "Yogyakarta", "Indonésie"),
    (re.compile(r"\bbandung\b", re.I), "Bandung", "Indonésie"),
    (re.compile(r"\bkuala\s+lumpur\b|\bpetaling\s+jaya\b|\bcyberjaya\b", re.I), "Kuala Lumpur", "Malaisie"),
    (re.compile(r"\bpenang\b|\bgeorge\s+town\b", re.I), "Penang", "Malaisie"),
    (re.compile(r"\bjohor\s+bahru\b", re.I), "Johor Bahru", "Malaisie"),
    (re.compile(r"\bmanila\b|\bmanille\b|\bmakati\b|\btaguig\b|\bbonifacio\b", re.I), "Manille", "Philippines"),
    (re.compile(r"\bcebu\b", re.I), "Cebu", "Philippines"),
    # Inde
    (re.compile(r"\bbangalore\b|\bbengaluru\b", re.I), "Bangalore", "Inde"),
    (re.compile(r"\bmumbai\b|\bbombay\b", re.I), "Mumbai", "Inde"),
    (re.compile(r"\bhyderabad\b", re.I), "Hyderabad", "Inde"),
    (re.compile(r"\bnew\s+delhi\b|\bdelhi\b|\bnoida\b", re.I), "New Delhi", "Inde"),
    (re.compile(r"\bgurgaon\b|\bgurugram\b", re.I), "Gurgaon", "Inde"),
    (re.compile(r"\bpune\b", re.I), "Pune", "Inde"),
    (re.compile(r"\bchennai\b", re.I), "Chennai", "Inde"),
    # Moyen-Orient (Émirats arabes unis, Arabie saoudite, Qatar)
    (re.compile(r"\bdubai\b|\bdubaï\b", re.I), "Dubaï", "Émirats arabes unis"),
    (re.compile(r"\babu\s+dhabi\b|\babou\s+dabi\b", re.I), "Abou Dabi", "Émirats arabes unis"),
    (re.compile(r"\briyadh\b|\briyad\b", re.I), "Riyad", "Arabie saoudite"),
    (re.compile(r"\bdoha\b", re.I), "Doha", "Qatar"),

    # --- AFRIQUE ---
    # Maroc
    (re.compile(r"\bcasablanca\b|\bcasa\s+nearshore\b|\bsidi\s+maarouf\b", re.I), "Casablanca", "Maroc"),
    (re.compile(r"\brabat\b|\bsal[eé]\b|\btechnopolis\b", re.I), "Rabat", "Maroc"),
    (re.compile(r"\btangier\b|\btanger\b", re.I), "Tanger", "Maroc"),
    (re.compile(r"\bmarrakech\b|\bmarrakesh\b", re.I), "Marrakech", "Maroc"),
    (re.compile(r"\bf[eè]s\b|\bfez\b", re.I), "Fès", "Maroc"),
    (re.compile(r"\boujda\b", re.I), "Oujda", "Maroc"),
    (re.compile(r"\bagadir\b", re.I), "Agadir", "Maroc"),
    (re.compile(r"\bt[eé]touan\b", re.I), "Tétouan", "Maroc"),
    (re.compile(r"\bbenguerir\b|\bben\s+guerir\b", re.I), "Benguerir", "Maroc"),
    (re.compile(r"\bmohammedia\b", re.I), "Mohammedia", "Maroc"),
    (re.compile(r"\bkenitra\b|\bk[eé]nitra\b", re.I), "Kénitra", "Maroc"),
    # Afrique du Sud
    (re.compile(r"\bcape\s+town\b|\ble\s+cap\b|\bstellenbosch\b|\bcentury\s+city\b|\bbellville\b|\bwestern\s+cape\b", re.I), "Le Cap", "Afrique du Sud"),
    (re.compile(r"\bjohannesburg\b|\bsandton\b|\bmidrand\b|\brosebank\b|\bbryanston\b|\bgauteng\b", re.I), "Johannesburg", "Afrique du Sud"),
    (re.compile(r"\bpretoria\b|\bcenturion\b", re.I), "Pretoria", "Afrique du Sud"),
    (re.compile(r"\bdurban\b|\bumhlanga\b|\bpietermaritzburg\b|\bkwazulu[- ]natal\b", re.I), "Durban", "Afrique du Sud"),
    (re.compile(r"\bgqeberha\b|\bport\s+elizabeth\b|\beastern\s+cape\b", re.I), "Gqeberha", "Afrique du Sud"),
    # Afrique de l'Ouest, du Centre, de l'Est, Australe & Océan Indien
    (re.compile(r"\bdakar\b|\bdiamniadio\b", re.I), "Dakar", "Sénégal"),
    (re.compile(r"\babidjan\b|\bcocody\b|\bplateau,\s*abidjan\b|\babidjan,\s*plateau\b", re.I), "Abidjan", "Côte d'Ivoire"),
    (re.compile(r"\bnairobi\b|\bwestlands\b", re.I), "Nairobi", "Kenya"),
    (re.compile(r"\bmombasa\b", re.I), "Mombasa", "Kenya"),
    (re.compile(r"\blagos\b|\bvictoria\s+island\b|\bikoyi\b|\blekki\b", re.I), "Lagos", "Nigeria"),
    (re.compile(r"\babuja\b", re.I), "Abuja", "Nigeria"),
    (re.compile(r"\bcairo\b|\ble\s+caire\b|\bgiza\b|\bnew\s+cairo\b|\bmaadi\b|\bsmart\s+village\b|\b6th\s+of\s+october\b|\bnasr\s+city\b", re.I), "Le Caire", "Égypte"),
    (re.compile(r"\balexandria\b|\balexandrie\b", re.I), "Alexandrie", "Égypte"),
    (re.compile(r"\btunis\b|\bariana\b|\bsfax\b|\bsousse\b|\bben\s+arous\b|\bmonastir\b|\bberges\s+du\s+lac\b|\blac\s*[12]\b", re.I), "Tunis", "Tunisie"),
    (re.compile(r"\baccra\b", re.I), "Accra", "Ghana"),
    (re.compile(r"\bkigali\b", re.I), "Kigali", "Rwanda"),
    (re.compile(r"\bkampala\b|\bentebbe\b", re.I), "Kampala", "Ouganda"),
    (re.compile(r"\bdar\s+es\s+salaam\b", re.I), "Dar es Salaam", "Tanzanie"),
    (re.compile(r"\blusaka\b", re.I), "Lusaka", "Zambie"),
    (re.compile(r"\bdouala\b", re.I), "Douala", "Cameroun"),
    (re.compile(r"\byaound[eé]\b", re.I), "Yaoundé", "Cameroun"),
    (re.compile(r"\bkinshasa\b", re.I), "Kinshasa", "RD Congo"),
    (re.compile(r"\bgaborone\b", re.I), "Gaborone", "Botswana"),
    (re.compile(r"\bwindhoek\b", re.I), "Windhoek", "Namibie"),
    (re.compile(r"\bmaputo\b", re.I), "Maputo", "Mozambique"),
    (re.compile(r"\bluanda\b", re.I), "Luanda", "Angola"),
    (re.compile(r"\bharare\b", re.I), "Harare", "Zimbabwe"),
    # Algérie
    (
        re.compile(
            r"\balgiers\b|\balger\b|\bbab\s+ezzouar\b|\bhydra\b|\bch[eé]raga\b|"
            r"\bbir\s+mourad\s+ra[iï]s\b|\bbirkhadem\b|\bkouba\b|\bdar\s+el\s+be[iï]da\b|"
            r"\brouiba\b|\bel\s+harrach\b|\bd[eé]ly\s+ibrahim\b|\bel\s+biar\b|\bel\s+achour\b|"
            r"\bdraria\b|\bbouzareah\b|\bel\s+mouradia\b|\bsidi\s+m['’]hamed\b",
            re.I,
        ),
        "Alger",
        "Algérie",
    ),
    (re.compile(r"\boran\b", re.I), "Oran", "Algérie"),
    (re.compile(r"\bconstantine\b", re.I), "Constantine", "Algérie"),
    (re.compile(r"\bannaba\b", re.I), "Annaba", "Algérie"),
    (re.compile(r"\bb[eé]ja[iï]a\b", re.I), "Béjaïa", "Algérie"),
    (re.compile(r"\btizi\s+ouzou\b", re.I), "Tizi Ouzou", "Algérie"),
    (re.compile(r"\bs[eé]tif\b", re.I), "Sétif", "Algérie"),
    (re.compile(r"\bblida\b", re.I), "Blida", "Algérie"),
    (re.compile(r"\btlemcen\b", re.I), "Tlemcen", "Algérie"),
    (re.compile(r"\bhassi\s+messaoud\b", re.I), "Hassi Messaoud", "Algérie"),
    (re.compile(r"\bskikda\b", re.I), "Skikda", "Algérie"),
    (re.compile(r"\bsidi\s+bel\s+abb[eè]s\b", re.I), "Sidi Bel Abbès", "Algérie"),
    (re.compile(r"\bmostaganem\b", re.I), "Mostaganem", "Algérie"),
    (re.compile(r"\bboumerd[eè]s\b", re.I), "Boumerdès", "Algérie"),
    (re.compile(r"\btipaza\b", re.I), "Tipaza", "Algérie"),
    (re.compile(r"\bbatna\b", re.I), "Batna", "Algérie"),
    (re.compile(r"\bbiskra\b", re.I), "Biskra", "Algérie"),
    (re.compile(r"\bouargla\b", re.I), "Ouargla", "Algérie"),
    (re.compile(r"\bcotonou\b", re.I), "Cotonou", "Bénin"),
    (re.compile(r"\blom[eé]\b", re.I), "Lomé", "Togo"),
    (re.compile(r"\bbamako\b", re.I), "Bamako", "Mali"),
    (re.compile(r"\bouagadougou\b", re.I), "Ouagadougou", "Burkina Faso"),
    (re.compile(r"\baddis\s+ababa\b|\baddis[- ]abeba\b", re.I), "Addis-Abeba", "Éthiopie"),
    (re.compile(r"\bport\s+louis\b|\beb[eè]ne\b|\bcybercity\b", re.I), "Port-Louis", "Maurice"),

    # --- EUROPE ---
    (re.compile(r"\blondon\b|\blondres\b", re.I), "Londres", "Royaume-Uni"),
    (re.compile(r"\bedinburgh\b", re.I), "Édimbourg", "Royaume-Uni"),
    (re.compile(r"\bmanchester\b", re.I), "Manchester", "Royaume-Uni"),
    (re.compile(r"\bcambridge,\s*uk\b|\bcambridge,\s*united\s+kingdom\b", re.I), "Cambridge", "Royaume-Uni"),
    (re.compile(r"\boxford\b", re.I), "Oxford", "Royaume-Uni"),
    (re.compile(r"\bbristol\b", re.I), "Bristol", "Royaume-Uni"),
    (re.compile(r"\bbarcelona\b|\bbarcelone\b", re.I), "Barcelone", "Espagne"),
    (re.compile(r"\bmadrid\b", re.I), "Madrid", "Espagne"),
    (re.compile(r"\bvalencia\b", re.I), "Valence", "Espagne"),
    (re.compile(r"\bm[aá]laga\b", re.I), "Malaga", "Espagne"),
    (re.compile(r"\bberlin\b", re.I), "Berlin", "Allemagne"),
    (re.compile(r"\bmunich\b|\bmünchen\b|\bmunchen\b", re.I), "Munich", "Allemagne"),
    (re.compile(r"\bfrankfurt\b", re.I), "Francfort", "Allemagne"),
    (re.compile(r"\bhamburg\b", re.I), "Hambourg", "Allemagne"),
    (re.compile(r"\bstuttgart\b", re.I), "Stuttgart", "Allemagne"),
    (re.compile(r"\bamsterdam\b", re.I), "Amsterdam", "Pays-Bas"),
    (re.compile(r"\brotterdam\b", re.I), "Rotterdam", "Pays-Bas"),
    (re.compile(r"\beindhoven\b", re.I), "Eindhoven", "Pays-Bas"),
    (re.compile(r"\butrecht\b", re.I), "Utrecht", "Pays-Bas"),
    (re.compile(r"\bdublin\b", re.I), "Dublin", "Irlande"),
    (re.compile(r"\bcork\b", re.I), "Cork", "Irlande"),
    (re.compile(r"\bzurich\b|\bzürich\b", re.I), "Zurich", "Suisse"),
    (re.compile(r"\bgeneva\b|\bgenève\b", re.I), "Genève", "Suisse"),
    (re.compile(r"\blausanne\b", re.I), "Lausanne", "Suisse"),
    (re.compile(r"\bbrussels\b|\bbruxelles\b", re.I), "Bruxelles", "Belgique"),
    (re.compile(r"\bmilan\b|\bmilano\b", re.I), "Milan", "Italie"),
    (re.compile(r"\brome\b|\broma\b", re.I), "Rome", "Italie"),
    (re.compile(r"\blisbon\b|\blisboa\b|\blisbonne\b", re.I), "Lisbonne", "Portugal"),
    (re.compile(r"\bporto\b", re.I), "Porto", "Portugal"),
    (re.compile(r"\bstockholm\b", re.I), "Stockholm", "Suède"),
    (re.compile(r"\bcopenhagen\b|\bkøbenhavn\b", re.I), "Copenhague", "Danemark"),
    (re.compile(r"\bwarsaw\b|\bwarszawa\b", re.I), "Varsovie", "Pologne"),
    (re.compile(r"\bkrak[oó]w\b|\bcracow\b", re.I), "Cracovie", "Pologne"),
    (re.compile(r"\bluxembourg\b", re.I), "Luxembourg", "Luxembourg"),
    (re.compile(r"\bvienna\b|\bwien\b", re.I), "Vienne", "Autriche"),
    (re.compile(r"\bhelsinki\b", re.I), "Helsinki", "Finlande"),
    (re.compile(r"\boslo\b", re.I), "Oslo", "Norvège"),
    (re.compile(r"\bprague\b|\bpraha\b", re.I), "Prague", "République tchèque"),
    (re.compile(r"\bbucharest\b|\bbucuresti\b|\bcluj\b", re.I), "Bucarest", "Roumanie"),
    (re.compile(r"\bbudapest\b", re.I), "Budapest", "Hongrie"),
    (re.compile(r"\bathens\b|\bathènes\b", re.I), "Athènes", "Grèce"),
    (re.compile(r"\bsofia\b", re.I), "Sofia", "Bulgarie"),

    # --- AMÉRIQUES & OCÉANIE ---
    (re.compile(r"\bnew\s+york\b|\bnyc\b|\bbrooklyn\b", re.I), "New York", "États-Unis"),
    (re.compile(r"\bsan\s+francisco\b", re.I), "San Francisco", "États-Unis"),
    (re.compile(r"\bboston\b|\bcambridge,\s*ma\b", re.I), "Boston", "États-Unis"),
    (re.compile(r"\bseattle\b|\bbellevue\b", re.I), "Seattle", "États-Unis"),
    (re.compile(r"\baustin\b", re.I), "Austin", "États-Unis"),
    (re.compile(r"\bchicago\b", re.I), "Chicago", "États-Unis"),
    (re.compile(r"\bmiami\b", re.I), "Miami", "États-Unis"),
    (re.compile(r"\blos\s+angeles\b|\bsanta\s+monica\b|\birvine\b", re.I), "Los Angeles", "États-Unis"),
    (re.compile(r"\bpalo\s+alto\b", re.I), "Palo Alto", "États-Unis"),
    (re.compile(r"\bmountain\s+view\b", re.I), "Mountain View", "États-Unis"),
    (re.compile(r"\bsunnyvale\b", re.I), "Sunnyvale", "États-Unis"),
    (re.compile(r"\bsan\s+jose\b", re.I), "San Jose", "États-Unis"),
    (re.compile(r"\bsan\s+mateo\b|\bredwood\s+city\b|\bfoster\s+city\b", re.I), "San Mateo", "États-Unis"),
    (re.compile(r"\bmenlo\s+park\b", re.I), "Menlo Park", "États-Unis"),
    (re.compile(r"\bdenver\b|\bboulder\b", re.I), "Denver", "États-Unis"),
    (re.compile(r"\batlanta\b", re.I), "Atlanta", "États-Unis"),
    (re.compile(r"\bwashington,?\s*d\.?c\.?\b|\bmclean\b|\barlington,\s*va\b", re.I), "Washington D.C.", "États-Unis"),
    (re.compile(r"\bpittsburgh\b", re.I), "Pittsburgh", "États-Unis"),
    (re.compile(r"\bphiladelphia\b", re.I), "Philadelphie", "États-Unis"),
    (re.compile(r"\bsan\s+diego\b", re.I), "San Diego", "États-Unis"),
    (re.compile(r"\btoronto\b", re.I), "Toronto", "Canada"),
    (re.compile(r"\bmontr[eé]al\b", re.I), "Montréal", "Canada"),
    (re.compile(r"\bvancouver\b", re.I), "Vancouver", "Canada"),
    (re.compile(r"\bottawa\b", re.I), "Ottawa", "Canada"),
    (re.compile(r"\bwaterloo\b", re.I), "Waterloo", "Canada"),
    (re.compile(r"\bcalgary\b", re.I), "Calgary", "Canada"),
    (re.compile(r"\bmexico\s+city\b|\bcdmx\b", re.I), "Mexico", "Mexique"),
    (re.compile(r"\bs[aã]o\s+paulo\b", re.I), "São Paulo", "Brésil"),
    (re.compile(r"\bbuenos\s+aires\b", re.I), "Buenos Aires", "Argentine"),
    (re.compile(r"\bbogot[aá]\b", re.I), "Bogota", "Colombie"),
    (re.compile(r"\bsantiago\b", re.I), "Santiago", "Chili"),
    (re.compile(r"\bsydney\b|\bsurry\s+hills\b|\bpyrmont\b|\bparramatta\b", re.I), "Sydney", "Australie"),
    (re.compile(r"\bmelbourne\b|\bcremorne\b|\bdocklands\b", re.I), "Melbourne", "Australie"),
    (re.compile(r"\bbrisbane\b", re.I), "Brisbane", "Australie"),
    (re.compile(r"\bperth\b", re.I), "Perth", "Australie"),
    (re.compile(r"\badelaide\b", re.I), "Adelaide", "Australie"),
    (re.compile(r"\bcanberra\b", re.I), "Canberra", "Australie"),
    (re.compile(r"\bauckland\b", re.I), "Auckland", "Nouvelle-Zélande"),
]

COUNTRY_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    # Asie & Moyen-Orient
    (re.compile(r"\b(china|chine|prc)\b|中国", re.I), "Chine"),
    (re.compile(r"\b(japan|japon)\b|日本", re.I), "Japon"),
    (re.compile(r"\b(south\s+korea|republic\s+of\s+korea|korea|corée)\b|대한민국|한국", re.I), "Corée du Sud"),
    (re.compile(r"\b(vietnam|viet\s+nam)\b", re.I), "Vietnam"),
    (re.compile(r"\b(thailand|thaïlande|thailande)\b", re.I), "Thaïlande"),
    (re.compile(r"\b(singapore|singapour)\b", re.I), "Singapour"),
    (re.compile(r"\b(taiwan|taïwan)\b", re.I), "Taïwan"),
    (re.compile(r"\bhong\s+kong\b", re.I), "Hong Kong"),
    (re.compile(r"\b(indonesia|indonésie|indonesie)\b", re.I), "Indonésie"),
    (re.compile(r"\b(malaysia|malaisie)\b", re.I), "Malaisie"),
    (re.compile(r"\bphilippines\b", re.I), "Philippines"),
    (re.compile(r"\b(india|inde)\b", re.I), "Inde"),
    (re.compile(r"\b(cambodia|cambodge)\b", re.I), "Cambodge"),
    (re.compile(r"\bsri\s+lanka\b", re.I), "Sri Lanka"),
    (re.compile(r"\b(united\s+arab\s+emirates|\buae\b|émirats)\b", re.I), "Émirats arabes unis"),
    (re.compile(r"\b(saudi\s+arabia|arabie\s+saoudite)\b", re.I), "Arabie saoudite"),
    (re.compile(r"\bqatar\b", re.I), "Qatar"),
    # Afrique
    (re.compile(r"\b(morocco|maroc)\b", re.I), "Maroc"),
    (re.compile(r"\b(south\s+africa|afrique\s+du\s+sud)\b", re.I), "Afrique du Sud"),
    (re.compile(r"\b(senegal|sénégal)\b", re.I), "Sénégal"),
    (re.compile(r"\b(ivory\s+coast|c[oô]te\s+d['’]ivoire)\b", re.I), "Côte d'Ivoire"),
    (re.compile(r"\bkenya\b", re.I), "Kenya"),
    (re.compile(r"\bnigeria\b", re.I), "Nigeria"),
    (re.compile(r"\b(egypt|égypte|egypte)\b", re.I), "Égypte"),
    (re.compile(r"\b(tunisia|tunisie)\b", re.I), "Tunisie"),
    (re.compile(r"\bghana\b", re.I), "Ghana"),
    (re.compile(r"\brwanda\b", re.I), "Rwanda"),
    (re.compile(r"\b(mauritius|maurice)\b", re.I), "Maurice"),
    (re.compile(r"\b(uganda|ouganda)\b", re.I), "Ouganda"),
    (re.compile(r"\b(tanzania|tanzanie)\b", re.I), "Tanzanie"),
    (re.compile(r"\b(cameroon|cameroun)\b", re.I), "Cameroun"),
    (re.compile(r"\b(algeria|algérie)\b", re.I), "Algérie"),
    (re.compile(r"\b(benin|bénin)\b", re.I), "Bénin"),
    (re.compile(r"\btogo\b", re.I), "Togo"),
    (re.compile(r"\bmali\b", re.I), "Mali"),
    (re.compile(r"\bburkina\s+faso\b", re.I), "Burkina Faso"),
    (re.compile(r"\b(ethiopia|éthiopie)\b", re.I), "Éthiopie"),
    (re.compile(r"\b(zambia|zambie)\b", re.I), "Zambie"),
    (re.compile(r"\b(dr\s*congo|drc|democratic\s+republic\s+of\s+(?:the\s+)?congo|rdc)\b", re.I), "RD Congo"),
    (re.compile(r"\bbotswana\b", re.I), "Botswana"),
    (re.compile(r"\b(namibia|namibie)\b", re.I), "Namibie"),
    (re.compile(r"\bmozambique\b", re.I), "Mozambique"),
    (re.compile(r"\bangola\b", re.I), "Angola"),
    (re.compile(r"\bzimbabwe\b", re.I), "Zimbabwe"),
    # Europe
    (re.compile(r"\b(united\s+kingdom|great\s+britain|england|scotland|\buk\b)\b", re.I), "Royaume-Uni"),
    (re.compile(r"\b(spain|españa|espagne)\b", re.I), "Espagne"),
    (re.compile(r"\b(germany|deutschland|allemagne)\b", re.I), "Allemagne"),
    (re.compile(r"\b(netherlands|nederland|pays-bas|the\s+netherlands)\b", re.I), "Pays-Bas"),
    (re.compile(r"\b(ireland|irlande)\b", re.I), "Irlande"),
    (re.compile(r"\b(switzerland|schweiz|suisse)\b", re.I), "Suisse"),
    (re.compile(r"\b(belgium|belgique|belgië)\b", re.I), "Belgique"),
    (re.compile(r"\b(italy|italia|italie)\b", re.I), "Italie"),
    (re.compile(r"\bportugal\b", re.I), "Portugal"),
    (re.compile(r"\b(sweden|sverige|suède)\b", re.I), "Suède"),
    (re.compile(r"\b(denmark|danmark|danemark)\b", re.I), "Danemark"),
    (re.compile(r"\b(poland|polska|pologne)\b", re.I), "Pologne"),
    (re.compile(r"\bluxembourg\b", re.I), "Luxembourg"),
    (re.compile(r"\b(austria|österreich|autriche)\b", re.I), "Autriche"),
    (re.compile(r"\b(finland|finlande)\b", re.I), "Finlande"),
    (re.compile(r"\b(norway|norvège)\b", re.I), "Norvège"),
    (re.compile(r"\b(czech\s+republic|czechia)\b", re.I), "République tchèque"),
    (re.compile(r"\b(romania|roumanie)\b", re.I), "Roumanie"),
    (re.compile(r"\b(hungary|hongrie)\b", re.I), "Hongrie"),
    (re.compile(r"\b(greece|grèce)\b", re.I), "Grèce"),
    (re.compile(r"\b(bulgaria|bulgarie)\b", re.I), "Bulgarie"),
    # Océanie (placé avant les codes d'États US à 2 lettres pour que "WA 6008" ou "WA, Australia" soit bien classé en Australie)
    (
        re.compile(
            r"\b(australia|australie|new\s+south\s+wales|queensland|western\s+australia|south\s+australia|australian\s+capital\s+territory|anz)\b"
            r"|(?:,\s*|\b)(?-i:NSW|VIC|QLD)\b"
            r"|\b(?:AU|AUS|Australia)\s*[-–,/]\s*(?:WA|SA)\b"
            r"|\b(?:WA|SA)\s*[-–,/]\s*(?:AU|AUS|Australia)\b"
            r"|\bWA\s+6\d{3}\b|\bSA\s+5\d{3}\b",
            re.I,
        ),
        "Australie",
    ),
    (re.compile(r"\b(new\s+zealand|nouvelle-zélande)\b", re.I), "Nouvelle-Zélande"),
    # Amériques
    (re.compile(r"\b(united\s+states|usa|u\.s\.a\.|u\.s\.)\b", re.I), "États-Unis"),
    (re.compile(r",\s*(CA|NY|MA|TX|WA|IL|FL|GA|CO|PA|VA|DC|NC|NJ|OH|MI|OR|UT|MD|AZ|MN)\b"), "États-Unis"),
    (re.compile(r"\bcanada\b|,\s*(ON|QC|BC|AB)\b", re.I), "Canada"),
    (re.compile(r"\b(mexico|mexique)\b", re.I), "Mexique"),
    (re.compile(r"\b(brazil|brasil|brésil)\b", re.I), "Brésil"),
    (re.compile(r"\b(argentina|argentine)\b", re.I), "Argentine"),
    (re.compile(r"\b(colombia|colombie)\b", re.I), "Colombie"),
    (re.compile(r"\b(chile|chili)\b", re.I), "Chili"),
]

# Studios de jeux vidéo : leurs stages techniques/créatifs remontent prioritairement en "Jeux Vidéo"
GAMING_COMPANIES = {
    "riot games",
    "roblox",
    "unity",
    "niantic",
    "supercell",
    "epic games",
    "bungie",
    "scopely",
    "pocket gems",
    "zynga",
    "ubisoft",
    "gameloft",
    "thatgamecompany",
    "vrchat",
}


# Maisons / groupes Mode, Beauté & Luxe : leurs stages cœur métier remontent en "Mode & Luxe"
FASHION_COMPANIES = {
    "lvmh",
    "h&m group",
    "khaite",
    "alo yoga",
    "amorepacific",
    "case agency",
    "love, bonito",
    "retrofête",
    "retrofete",
    "luxasia",
    "lamour",
    "o my bag",
    "pickle",
    "sephora",
    "hugo boss",
    "christian dior",
}


# =============================================================================
# FONCTIONS DE PARSING & HEURISTIQUES MÉTIER
# =============================================================================

def strip_html(raw_html: str) -> str:
    """Convertit un contenu HTML en texte brut propre."""
    if not raw_html:
        return ""
    unescaped = html.unescape(html.unescape(raw_html))
    cleaned = re.sub(r"<[^>]+>", " ", unescaped)
    return re.sub(r"\s+", " ", cleaned).strip()


def is_internship_title(title: str, employment_type: str = "") -> bool:
    """Vérifie strictement que l'intitulé et le contrat correspondent à un vrai stage (exclut CDI, alternance et faux positifs anglais 'stage')."""
    if not title:
        return False
    if INTERN_TITLE_NEGATIVE_RE.search(title):
        return False
    if re.search(r"\bcdi\b", title, re.I) and not re.search(
        r"(pr[eé][\s-]?embauche|tremplin|opportunit[eé]|embauche)\b", title, re.I
    ):
        return False
    if not INTERN_TITLE_POSITIVE_RE.search(title):
        return False

    has_unambiguous_intern = bool(UNAMBIGUOUS_INTERN_RE.search(title))
    if not has_unambiguous_intern:
        if ENGLISH_FALSE_STAGE_RE.search(title):
            return False
        if not FRENCH_OR_DUTCH_STAGE_RE.search(title):
            return False

    emp_lower = (employment_type or "").strip().lower()
    if emp_lower:
        if re.search(r"\b(freelance|contractor|cdd|cdi|apprentice|apprenticeship|alternance)\b", emp_lower):
            return False
        if re.search(r"\b(permanent|fulltime_permanent|festanstellung)\b", emp_lower) and not has_unambiguous_intern:
            return False
        if (
            emp_lower in {"full-time", "fulltime", "full_time"}
            and not has_unambiguous_intern
            and not re.search(r"^\s*stage\b|\boffre\s+de\s+stage\b", title, re.I)
        ):
            return False

    return True


def get_region_for_country(country_fr: str) -> str:
    """Retourne la région géographique associée au pays."""
    return COUNTRY_REGIONS.get(country_fr, "Europe")


HOMONYM_CITIES = {"Cambridge", "Perth", "Victoria"}
NORTH_AMERICA_LONDON_RE = re.compile(
    r"\b(?:ontario|kentucky|ohio)\b|(?:,\s*|\b)(?-i:ON|KY|OH)\b",
    re.IGNORECASE,
)
GENERIC_COUNTRY_CITY_NAMES = {
    "us",
    "usa",
    "u.s.",
    "u.s.a.",
    "uk",
    "u.k.",
    "united kingdom",
    "deutschland",
    "germany",
    "australia",
    "south africa",
    "malaysia",
    "indonesia",
    "united states",
    "ireland",
    "india",
}
FAKE_TEST_COMPANIES = {"ats test", "test company"}


def _parse_single_chunk(chunk: str, iso_country: str = "") -> tuple[str, str, str, str] | None:
    """Extrait (ville, pays_fr, drapeau, region) pour un segment géographique."""
    iso_clean = (iso_country or "").strip().lower()
    if iso_clean == "fr":
        return None

    if FRANCE_LOCATIONS_RE.search(chunk):
        return None

    # 1. Ville internationale connue
    for city_re, city_fr, country_fr in KNOWN_CITIES:
        if city_re.search(chunk):
            # Autorise l'override par iso_country uniquement pour les villes homonymes explicites
            # (et Londres seulement si Ontario/ON, Kentucky/KY ou Ohio/OH est explicitement mentionné)
            if iso_clean and iso_clean in ISO_COUNTRY_MAP:
                iso_mapped = ISO_COUNTRY_MAP[iso_clean]
                allow_iso_override = city_fr in HOMONYM_CITIES or (
                    city_fr == "Londres" and bool(NORTH_AMERICA_LONDON_RE.search(chunk))
                )
                if allow_iso_override and iso_mapped != country_fr:
                    country_fr = iso_mapped
            return (
                city_fr,
                country_fr,
                COUNTRY_FLAGS.get(country_fr, "🌍"),
                get_region_for_country(country_fr),
            )

    # 2. Code pays ISO 2 lettres fourni par l'ATS (SmartRecruiters, etc.)
    detected_country: str | None = ISO_COUNTRY_MAP.get(iso_clean) if iso_clean else None

    # 3. Nom de pays ou code d'État dans la chaîne
    if not detected_country:
        for country_re, country_fr in COUNTRY_PATTERNS:
            if country_re.search(chunk):
                detected_country = country_fr
                break

    if not detected_country:
        return None

    parts = [p.strip() for p in chunk.split(",") if p.strip()]
    city = parts[0] if parts else detected_country
    city = re.sub(r"^(remote\s*[-–:]\s*)", "", city, flags=re.I).strip()
    if not city or city.lower() in {"remote", "hybrid", "onsite", "on-site"}:
        city = "Télétravail" if "remote" in chunk.lower() else detected_country
    elif city.lower() in GENERIC_COUNTRY_CITY_NAMES:
        city = detected_country

    return (
        city,
        detected_country,
        COUNTRY_FLAGS.get(detected_country, "🌍"),
        get_region_for_country(detected_country),
    )


def _extract_known_city_from_title(title: str) -> tuple[str, str, str, str] | None:
    """Résout une grande ville internationale explicitement présente dans l'intitulé du poste."""
    if not title or FRANCE_LOCATIONS_RE.search(title):
        return None
    for city_re, city_fr, country_fr in KNOWN_CITIES:
        if city_re.search(title):
            return (
                city_fr,
                country_fr,
                COUNTRY_FLAGS.get(country_fr, "🌍"),
                get_region_for_country(country_fr),
            )
    return None


def parse_foreign_location(raw_location: str, iso_country: str = "") -> tuple[str, str, str, str] | None:
    """
    Extrait (ville, pays_fr, drapeau, region) hors France.
    Si une annonce mentionne plusieurs bureaux dans le monde, privilégie l'Asie et l'Afrique.
    """
    if (iso_country or "").strip().lower() == "fr":
        return None

    if not raw_location or not raw_location.strip():
        if iso_country:
            return _parse_single_chunk(iso_country, iso_country)
        return None

    chunks = [c.strip() for c in re.split(r"[;|/•]+", raw_location) if c.strip()]
    parsed_candidates: list[tuple[str, str, str, str]] = []

    for chunk in chunks:
        parsed = _parse_single_chunk(chunk, iso_country)
        if parsed:
            parsed_candidates.append(parsed)

    if not parsed_candidates:
        return None

    # Priorité aux bureaux Asie / Afrique / Océanie / Moyen-Orient lorsqu'une offre est multi-sites
    for cand in parsed_candidates:
        if cand[3] in {"Asie", "Afrique", "Océanie", "Moyen-Orient"}:
            return cand

    return parsed_candidates[0]


def classify_domain(
    title: str,
    department: str = "",
    description: str = "",
    company_name: str = "",
) -> str:
    """
    Classe le poste dans l'un des 8 domaines du site (Tech fusionné dans Informatique) :
    Jeux Vidéo | Design | Finance | Marketing | Business Development | Transport & Logistique | Informatique | Autre.
    Priorise strictement l'intitulé du poste (`title`) avant le département (`department`) afin d'éviter
    que le secteur global d'une entreprise (ex. véhicules autonomes, livraison, tests labo) ne fausse le métier.
    """
    title_lower = (title or "").strip().lower()
    dept_lower = (department or "").strip().lower()
    role_text = f"{title_lower} {dept_lower}".strip()
    desc_snippet = (description or "")[:2000].lower()
    comp_lower = (company_name or "").strip().lower()

    # 0. GARDE-FOUS MÉTIERS HORS IT / LOGISTIQUE SUR LE TITRE (RH, Juridique, Chimie/Labo, BTP/Matériaux/Sécurité)
    if re.search(
        r"\b("
        r"human\s+resources|\bhr\b|\brh\b|ressources\s+humaines|talent\s+acquisition|"
        r"recruiting|recruitment|people\s+(?:associate|operations|partner|team)|"
        r"compensation\s+&\s+benefits|learning\s+(?:and|&)\s+development|employer\s+branding"
        r")\b",
        title_lower,
    ) and not re.search(
        r"\b(hris|workday|forward\s+deployed|engineer|developer|software|data|analytics|tech|machine\s+learning)\b",
        title_lower,
    ):
        return "Autre"

    if re.search(
        r"\b("
        r"legal|counsel|juridique|droit|advocatuur|notarieel|paralegal|"
        r"privacy|public\s+policy|government\s+affairs|\besg\b|sustainability"
        r")\b",
        title_lower,
    ) and not re.search(r"\b(software|data\s+scien|machine\s+learning|developer)\b", title_lower):
        return "Autre"

    if re.search(
        r"\b("
        r"chemisch|chemische|chemie|chemical|chemistry|biolog(?:y|ical)|biochem|pharmaceut|"
        r"electroplating|thin[- ]film|metallurg|concrete|construction|civil\s+engineer|geotech|"
        r"environmental\s+health|\behs\b|safety\s+intern(?:ship)?|non[- ]clinical|aquatic|agronom|"
        r"lab\s+intern|fysisch\s+laboratorium|mechanical\s+engineer|electrical\s+engineer(?:ing)?"
        r")\b",
        title_lower,
    ) and not re.search(r"\b(software|data\s+scien|machine\s+learning|full[\s-]?stack|front[\s-]?end|back[\s-]?end|devops|embedded\s+software)\b", title_lower):
        return "Autre"

    # 1. JEUX VIDÉO (Studio gaming hors fonctions support, ou titre explicite Jeux Vidéo)
    is_corporate_non_gaming = bool(
        re.search(
            r"\b(finance|accounting|tax|audit|treasury|legal|counsel|payroll|\bhr\b|human\s+resources|recruiting|talent\s+acquisition)\b",
            role_text,
        )
    )
    if comp_lower in GAMING_COMPANIES and not is_corporate_non_gaming:
        return "Jeux Vidéo"

    if re.search(
        r"\b("
        r"game|games|gaming|gameplay|level\s+design|unreal|unity|esports|e-sports|"
        r"3d\s+character|game\s+art|narrative\s+design|game\s+design(?:er)?|shader|vfx"
        r")\b",
        title_lower,
    ):
        return "Jeux Vidéo"

    # 1b. MODE & LUXE (Maisons mode/beauté/luxe hors IT/support pur, ou titre explicite mode/luxe)
    is_non_fashion_core = bool(
        re.search(
            r"\b("
            r"software|developer|data\s+engineer|machine\s+learning|devops|cybersecurity|"
            r"legal|counsel|accounting|tax|audit|payroll|human\s+resources|\bhr\b"
            r")\b",
            role_text,
        )
    )
    if comp_lower in FASHION_COMPANIES and not is_non_fashion_core:
        return "Mode & Luxe"

    fashion_title_re = re.compile(
        r"\b("
        r"fashion|apparel|luxury|luxe|menswear|womenswear|\brtw\b|ready[\s-]?to[\s-]?wear|"
        r"pr[eê]t[\s-]?[aà][\s-]?porter|visual\s+merchandising|merchandising|textile|garment|"
        r"stylist|styling|showroom|couture|footwear|sneakers|eyewear|jewelry|joaillerie|"
        r"horlogerie|watchmaking|leather\s+goods|maroquinerie|cosmetics|fragrance|parfums|"
        r"atelier|pattern\s+maker|mod[eé]liste|travel\s+retail|retail\s+management|boutique|beauty\s+marketing"
        r")\b"
    )
    if fashion_title_re.search(title_lower):
        return "Mode & Luxe"

    if re.search(
        r"\b(product\s+development|buying|buyer|brand|events|digital\s+intern)\b",
        title_lower,
    ) and re.search(
        r"\b(luxury\s+fashion|fashion\s+design|apparel|womenswear|menswear|garment|textile|beauty\s+luxury|parfums\s+christian\s+dior)\b",
        desc_snippet,
    ):
        return "Mode & Luxe"

    # 2. DESIGN (Titre d'abord — avant le fallback description Jeux Vidéo pour ne pas dérouter Motion/Product Designer)
    design_re = re.compile(
        r"\b("
        r"ui|ux|ui/ux|ux/ui|product\s+design(?:er)?|graphic\s+design(?:er)?|"
        r"brand\s+design(?:er)?|visual\s+design(?:er)?|motion(?:\s+design(?:er)?)?|"
        r"interaction\s+design(?:er)?|industrial\s+design(?:er)?|communication\s+design(?:er)?|"
        r"design\s+system|design\s+intern|designer|figma|art\s+director|3d\s+artist|illustrator"
        r")\b"
    )
    if design_re.search(title_lower):
        return "Design"

    # 2b. Fallback description Jeux Vidéo (uniquement si le titre n'est pas Design ni une fonction support)
    if (
        not re.search(r"\b(finance|accounting|tax|marketing|sales|legal|\bhr\b|supply\s+chain|logistics)\b", title_lower)
        and re.search(
            r"\b(gameplay|level\s+design|unreal\s+engine|unity\s+3d|game\s+engine|game\s+development|3d\s+character|game\s+art|narrative\s+design)\b",
            desc_snippet,
        )
    ):
        return "Jeux Vidéo"

    # 3. FINANCE (Titre d'abord — avant Transport/Opérations pour capter Treasury/Tax/Financial Operations & Trading)
    finance_re = re.compile(
        r"\b("
        r"finance|financial|fp&a|accounting|accountant|comptabilit[eé]|audit|tax|fiscaal|"
        r"treasury|actuarial|investment|investor|controller|controlling|corporate\s+development|"
        r"quant|quantitative|trading|trader|credit|enterprise\s+risk|risk\s+management|"
        r"debt\s+advisory|investment\s+banking|payment\s+risk|risk\s+strategy|"
        r"wealth\s+management|asset\s+management|m&a|private\s+equity|venture\s+capital"
        r")\b"
    )
    if finance_re.search(title_lower):
        return "Finance"

    # 4. MARKETING (Titre d'abord)
    marketing_re = re.compile(
        r"\b("
        r"marketing|brand(?:\s+management)?|growth\s+marketing|demand\s+generation|social\s+media|"
        r"communications?|public\s+relations|\bpr\s+intern\b|content\s+marketing|influencer|"
        r"\bseo\b|\bsea\b|\bcrm\b|copywriter|community\s+manager|media\s+planning|consumer\s+insights"
        r")\b"
    )
    if marketing_re.search(title_lower):
        return "Marketing"

    # 5. TRANSPORT & LOGISTIQUE EXPLICITE SUR LE TITRE (Supply Chain, Logistics, Procurement, Fleet/Depot/Driver Ops)
    explicit_logistics_title_re = re.compile(
        r"\b("
        r"supply\s+chain|supply\s+operations|supply\s+management|supply\s+intern|supply\s+analytics|supply\s+flights|"
        r"logistics|logistique|transport|transportation|freight|shipping|"
        r"fleet|depot\s+operations|driver\s+operations|rider\s+operations|courier\s+operations|delivery\s+operations|"
        r"warehouse|fulfillment|inventory|procurement|strategic\s+sourcing|sourcing\s+intern|purchasing|achats|"
        r"import|export|customs|douane|demand\s+planning|manufacturing\s+&\s+logistics|production\s+planning"
        r")\b"
    )
    if explicit_logistics_title_re.search(title_lower):
        return "Transport & Logistique"

    # 6. INFORMATIQUE & TECH SUR LE TITRE (avant opérations génériques ou secteur de l'entreprise !)
    it_tech_title_re = re.compile(
        r"(?:\b("
        r"software|d[eé]veloppeu(?:r|se|rs)|developer(?:s)?|informatique|computer\s+science|"
        r"information\s+technolog(?:y|ies)|"
        r"front[\s-]?end|back[\s-]?end|full[\s-]?stack|web\s+dev|mobile\s+dev|\bios\b|android|"
        r"data\s+(?:scien(?:ce|tist)|engineer(?:ing)?|analys(?:t|is|es|e)|analytics|integration|platform|architect|governance)|"
        r"analyse\s+data|analytics\s+engineer(?:ing)?|"
        r"data\s*&\s*ia|ai\s*&\s*data|data\s+intern(?:ship)?|big\s+data|business\s+intelligence|\bbi\s+intern\b|"
        r"machine\s+learning|deep\s+learning|\bml\b|\bai\b|\bia\b|genai|generative|agentic|\bllm\b|\bnlp\b|"
        r"computer\s+vision|large\s+model|multimodal|sensor\s+simulation|autonomous\s+systems|robotics|"
        r"cyber(?:security|s[eé]curit[eé])?|infosec|information\s+security|application\s+security|"
        r"cloud\s+security|network\s+security|enterprise\s+security|product\s+security|security\s+engineer(?:ing)?|\bsoc\b|pentest(?:ing)?|intrusion|"
        r"cloud|devops|devsecops|mlops|\bsre\b|site\s+reliability|reliability\s+engineer|"
        r"platform\s+engineer|infrastructure\s+(?:engineer|intern(?:ship)?)|"
        r"systems?\s+engineer|network\s+engineer|solutions?\s+engineer|forward\s+deployed|"
        r"technical\s+support\s+engineer(?:ing)?|"
        r"firmware|embedded|hardware\s+(?:development|internship|engineer)|silicon|\bfpga\b|\basics?\b|mechatronica|mechatronics|"
        r"\bit\s+(?:intern|internship|support|service|operations|systems|infrastructure|project|specialist|solutions)\b|"
        r"tech\s+internship|working\s+student\s*[-–:]\s*tech|tech\s+project\s+management|"
        r"\bcto\b|qa\s+(?:engineer|intern|automation)|quality\s+assurance\s+(?:engineer|intern)|test\s+automation|software\s+test|"
        r"technical\s+program\s+manag(?:er|ement)|\btpm\s+intern\b|research\s+scien(?:ce|tist)|applied\s+scientist"
        r")\b"
        r"|ソフトウェアエンジニア|機械学習|セキュリティエンジニア|データアナリスト|MLプラットフォーム|アプライドML)",
        re.IGNORECASE,
    )
    if it_tech_title_re.search(title_lower):
        return "Informatique"

    # Product Management Tech (exclut mode / textile / merchandising type HUGO BOSS CAMEL & MTM)
    if re.search(
        r"\b(product\s+manag(?:er|ement)|associate\s+product\s+manager|\bapm\s+intern\b)\b",
        title_lower,
    ) and not re.search(r"\b(apparel|fashion|footwear|merchandising|camel|mtm|textile|cosmetics|luxury)\b", role_text):
        return "Informatique"

    # 7. BUSINESS DEVELOPMENT SUR LE TITRE
    bizdev_re = re.compile(
        r"\b("
        r"business\s+development|\bbizdev\b|sales|\bbdr\b|\bsdr\b|account\s+executive|"
        r"account\s+develop(?:ment|er)|account\s+manag(?:er|ement)|partnerships?|commercial|"
        r"customer\s+success|revenue|go[- ]to[- ]market|\bgtm\b"
        r")\b"
    )
    if bizdev_re.search(title_lower):
        return "Business Development"

    # 8. OPÉRATIONS TERRAIN / LOGISTIQUE SUR LE TITRE (hors People/HR/Legal/IT/Product/Technical/Security/Marketing/Sales Ops)
    is_non_logistics_ops = bool(
        re.search(
            r"\b("
            r"people\s+operations|hr\s+operations|legal\s+operations|revenue\s+operations|"
            r"sales\s+operations|marketing\s+operations|security\s+operations|it\s+operations|"
            r"technical\s+operations|product\s+operations|business\s+operations|clinical\s+operations|"
            r"devsecops|mlops"
            r")\b",
            role_text,
        )
    )
    if not is_non_logistics_ops and re.search(
        r"\b(operations\s+intern|intern\s*[-–,:]\s*operations|operations,\s*project|city\s+operations|field\s+operations|global\s+operations|manufacturing\s+engineer)\b",
        title_lower,
    ):
        return "Transport & Logistique"

    # 9. FALLBACK SECONDAIRE SUR LE DÉPARTEMENT (uniquement si le titre était générique)
    if dept_lower:
        if design_re.search(dept_lower):
            return "Design"
        if finance_re.search(dept_lower):
            return "Finance"
        if marketing_re.search(dept_lower):
            return "Marketing"
        if bizdev_re.search(dept_lower):
            return "Business Development"
        if explicit_logistics_title_re.search(dept_lower):
            return "Transport & Logistique"
        if re.search(
            r"\b(software\s+engineering|data\s+science|machine\s+learning|artificial\s+intelligence|cybersecurity|information\s+technology|cloud\s+infrastructure)\b",
            dept_lower,
        ):
            return "Informatique"

    return "Autre"


def extract_duration(title: str, description: str, country_fr: str) -> tuple[str, str]:
    """Détermine (dureeCategorie, duree) parmi ("2-3 mois" | "4-6 mois")."""
    combined = f"{title} {description[:2500]}".lower()

    weeks_range = re.search(r"\b(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*weeks\b", combined)
    if weeks_range:
        max_w = int(weeks_range.group(2))
        if max_w <= 14:
            return "2-3 mois", f"3 mois ({weeks_range.group(1)}–{max_w} sem.)"
        if max_w <= 28:
            months = max(4, min(6, round(max_w / 4.3)))
            return "4-6 mois", f"{months} mois ({max_w} sem.)"

    weeks_single = re.search(r"\b(8|10|11|12|13|14|16|20|24|26)\s*weeks\b", combined)
    if weeks_single:
        w = int(weeks_single.group(1))
        if w <= 14:
            return "2-3 mois", f"3 mois ({w} sem.)"
        months = max(4, min(6, round(w / 4.3)))
        return "4-6 mois", f"{months} mois ({w} sem.)"

    months_range = re.search(r"\b([2-6])\s*(?:-|–|to|à)\s*([3-6])\s*(?:months?|mois)\b", combined)
    if months_range:
        m_min, m_max = int(months_range.group(1)), int(months_range.group(2))
        if m_max <= 3:
            return "2-3 mois", f"{m_min} à {m_max} mois"
        return "4-6 mois", f"{m_min} à {m_max} mois"

    months_single = re.search(r"\b([2-6])\s*(?:-|–|\s)?(?:months?|mois)\b", combined)
    if months_single:
        m = int(months_single.group(1))
        if m <= 3:
            return "2-3 mois", f"{m} mois"
        return "4-6 mois", f"{m} mois"

    if "pfe" in combined:
        return "4-6 mois", "6 mois"

    if "summer" in title.lower() and country_fr in {"États-Unis", "Royaume-Uni", "Canada"}:
        return "2-3 mois", "3 mois"

    if country_fr in {"États-Unis", "Royaume-Uni"}:
        return "2-3 mois", "Non précisé"

    return "4-6 mois", "Non précisé"


def extract_remuneration(description: str, structured_comp: str = "") -> str:
    """Extrait une mention lisible de la rémunération si elle figure dans l'offre."""
    if structured_comp and structured_comp.strip():
        return structured_comp.strip()

    if not description:
        return ""

    hourly = re.search(
        r"(\$|USD\s*|CAD\s*|SGD\s*|HKD\s*|CNY\s*|RMB\s*|€|£)\s*(\d{2,3}(?:\.\d{2})?)\s*(?:(?:-|–|to)\s*(?:\$|USD\s*|CAD\s*|SGD\s*|HKD\s*|CNY\s*|RMB\s*|€|£)?\s*(\d{2,3}(?:\.\d{2})?))?\s*(?:/\s*(?:hr|hour)|per\s+hour|\bhourly\b)",
        description,
        re.I,
    )
    if hourly:
        sym, low, high = hourly.group(1).strip(), hourly.group(2), hourly.group(3)
        if high:
            return f"{low}–{high} {sym} / h"
        return f"{low} {sym} / h"

    monthly = re.search(
        r"(\$|€|£|CAD\s*|SGD\s*|HKD\s*|CNY\s*|RMB\s*|CHF\s*|¥|JPY\s*)\s*(\d[\d,\s]{2,7})\s*(?:/\s*(?:mo|month|mois)|per\s+month|monthly|par\s+mois)",
        description,
        re.I,
    )
    if monthly:
        sym = monthly.group(1).strip()
        amount = monthly.group(2).replace(",", " ").strip()
        return f"{amount} {sym} / mois"

    return ""


def detect_badges(
    title: str,
    location_raw: str,
    description: str,
    country_fr: str,
    workplace_hint: str = "",
) -> tuple[bool, bool, bool]:
    """Détermine (conventionFr, visaFacilite, teletravailPartiel)."""
    text_lower = f"{title} {description}".lower()
    loc_lower = f"{location_raw} {workplace_hint}".lower()

    # 1. Convention de stage française
    explicit_agreement = bool(
        re.search(
            r"(convention\s+de\s+stage|internship\s+agreement|university\s+agreement|school\s+agreement|tripartite|convenio|pflichtpraktikum|\bpfe\b)",
            text_lower,
        )
    )
    no_agreement = bool(
        re.search(r"(no\s+internship\s+agreement|cannot\s+sign\s+.*agreement)", text_lower)
    )
    convention_fr = False if no_agreement else (explicit_agreement or country_fr in CONVENTION_FRIENDLY_COUNTRIES)

    # 2. Visa facilité (en excluant explicitement "must be authorized to work", "no visa sponsorship", "unable to sponsor")
    no_sponsorship = bool(
        re.search(
            r"("
            r"must\s+be\s+(?:legally\s+)?authorized\s+to\s+work|"
            r"no\s+visa\s+sponsorship|"
            r"without\s+(?:visa\s+)?sponsorship|"
            r"will\s+not\s+sponsor|"
            r"cannot\s+sponsor|"
            r"unable\s+to\s+sponsor|"
            r"not\s+eligible\s+for\s+(?:visa\s+)?sponsorship"
            r")",
            text_lower,
        )
    )
    positive_visa = bool(
        re.search(
            r"("
            r"visa\s+sponsorship|sponsor\s+visas?|j-1(?:\s+visa)?|\bj1\s+visa\b|"
            r"relocation|work\s+permit|immigration\s+support|visa\s+support"
            r")",
            text_lower,
        )
    )
    visa_facilite = (not no_sponsorship) and positive_visa

    # 3. Télétravail partiel / Hybride
    strictly_onsite = bool(re.search(r"(100%\s*on-?site|fully\s+on-?site|no\s+remote)", text_lower))
    hybrid_or_remote = bool(
        re.search(r"\b(hybrid|remote|flexible|télétravail)\b", f"{loc_lower} {text_lower[:1500]}")
    )
    teletravail_partiel = (not strictly_onsite) and hybrid_or_remote

    return convention_fr, visa_facilite, teletravail_partiel


def format_publication_date(raw_date: Any) -> tuple[str, float]:
    """Convertit une date ISO ou timestamp ms en libellé français + timestamp de tri."""
    now = datetime.now(timezone.utc)
    dt: datetime | None = None

    if isinstance(raw_date, (int, float)):
        ts = raw_date / 1000.0 if raw_date > 1e11 else float(raw_date)
        dt = datetime.fromtimestamp(ts, tz=timezone.utc)
    elif isinstance(raw_date, str) and raw_date.strip():
        cleaned = raw_date.strip().replace("Z", "+00:00")
        try:
            dt = datetime.fromisoformat(cleaned)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
        except ValueError:
            dt = None

    if not dt:
        return "Récent", 0.0

    delta_days = max(0, (now - dt).days)
    ts_sort = dt.timestamp()

    if delta_days == 0:
        return "Aujourd'hui", ts_sort
    if delta_days == 1:
        return "Il y a 1 jour", ts_sort
    if delta_days < 7:
        return f"Il y a {delta_days} jours", ts_sort
    if delta_days < 14:
        return "Il y a 1 semaine", ts_sort
    if delta_days <= 30:
        return f"Il y a {delta_days // 7} semaines", ts_sort
    return "Récent", ts_sort


# =============================================================================
# CONNECTEURS ATS PUBLICS (GREENHOUSE, LEVER, ASHBY, SMARTRECRUITERS)
# =============================================================================

# Slugs Greenhouse dont l'URL d'embed externe redirige vers une page générique/accueil :
# on les réécrit vers la vraie page de poste (ou l'embed direct Greenhouse qui ne redirige pas).
GREENHOUSE_CUSTOM_URL_TEMPLATES: dict[str, str] = {
    "daangn": "https://careers.daangn.com/jobs/role/{job_id}/",
    "sendbird": "https://boards.greenhouse.io/embed/job_app?for={slug}&token={job_id}",
}


def normalize_greenhouse_url(slug: str, job_id: Any, absolute_url: str) -> tuple[str, bool]:
    """
    Corrige les liens Greenhouse cassés ou redirigés vers une page d'accueil :
    - Applique les modèles vérifiés pour les slugs connus (ex. Karrot/daangn, Sendbird).
    - Pour toute URL externe portant `gh_jid=` sur un chemin vide ou `/`, bascule vers
      `https://job-boards.greenhouse.io/embed/job_app?for={slug}&token={job_id}` (qui affiche
      la fiche de poste sans déclencher la redirection racine du board).
    - Laisse intactes les URLs Greenhouse ou carrières dédiées déjà valides.
    Retourne (url_finale, was_fixed).
    """
    clean_url = (absolute_url or "").strip()
    slug_key = (slug or "").strip().lower()
    job_id_str = str(job_id or "").strip()

    if not job_id_str or not slug_key:
        return clean_url, False

    if slug_key in GREENHOUSE_CUSTOM_URL_TEMPLATES:
        normalized = GREENHOUSE_CUSTOM_URL_TEMPLATES[slug_key].format(
            slug=slug_key, job_id=job_id_str
        )
        return normalized, (normalized != clean_url)

    if clean_url:
        parsed = urlparse(clean_url)
        host = (parsed.netloc or "").lower()
        path = (parsed.path or "").strip()
        query = (parsed.query or "").lower()
        if "greenhouse.io" not in host and "gh_jid=" in query and path in {"", "/"}:
            return (
                f"https://job-boards.greenhouse.io/embed/job_app?for={slug_key}&token={job_id_str}",
                True,
            )

    return clean_url, False


def fetch_greenhouse(company: dict[str, str]) -> tuple[list[tuple[dict[str, Any], float]], int]:
    slug = company["slug"]
    company_name = company["name"]
    url = f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true"

    resp = requests.get(url, headers=HEADERS, timeout=REQUEST_TIMEOUT_SEC)
    resp.raise_for_status()
    jobs = resp.json().get("jobs", [])

    results: list[tuple[dict[str, Any], float]] = []
    fixed_urls_count = 0
    for job in jobs:
        title = (job.get("title") or "").strip()
        emp_type = str(job.get("employmentType") or "")
        if not is_internship_title(title, emp_type):
            continue

        loc_raw = (job.get("location") or {}).get("name") or ""
        parsed_loc = parse_foreign_location(loc_raw)
        if not parsed_loc:
            continue

        ville, pays, drapeau, region = parsed_loc
        description = strip_html(job.get("content") or "")
        departments = job.get("departments") or []
        dept_name = departments[0].get("name", "") if departments else ""

        domaine = classify_domain(title, dept_name, description, company_name)
        duree_cat, duree = extract_duration(title, description, pays)
        remuneration = extract_remuneration(description)
        conv_fr, visa_ok, remote_ok = detect_badges(title, loc_raw, description, pays)
        date_label, sort_ts = format_publication_date(job.get("updated_at"))

        final_url, was_fixed = normalize_greenhouse_url(
            slug, job.get("id"), str(job.get("absolute_url") or "")
        )
        if was_fixed:
            fixed_urls_count += 1

        offer = {
            "id": f"gh-{slug}-{job.get('id')}",
            "titre": title,
            "entreprise": company_name,
            "ville": ville,
            "pays": pays,
            "region": region,
            "drapeau": drapeau,
            "domaine": domaine,
            "dureeCategorie": duree_cat,
            "duree": duree,
            "remuneration": remuneration,
            "conventionFr": conv_fr,
            "visaFacilite": visa_ok,
            "teletravailPartiel": remote_ok,
            "datePublication": date_label,
            "url": final_url,
        }
        if offer["url"]:
            results.append((offer, sort_ts))

    return results, fixed_urls_count


def fetch_lever(company: dict[str, str]) -> list[tuple[dict[str, Any], float]]:
    slug = company["slug"]
    company_name = company["name"]
    url = f"https://api.lever.co/v0/postings/{slug}?mode=json"

    resp = requests.get(url, headers=HEADERS, timeout=REQUEST_TIMEOUT_SEC)
    resp.raise_for_status()
    postings = resp.json()
    if not isinstance(postings, list):
        return []

    results: list[tuple[dict[str, Any], float]] = []
    for post in postings:
        title = (post.get("text") or "").strip()
        categories = post.get("categories") or {}
        commitment = str(categories.get("commitment") or "")
        if not is_internship_title(title, commitment):
            continue

        all_locs = categories.get("allLocations") or []
        loc_raw = "; ".join(all_locs) if all_locs else (categories.get("location") or "")
        parsed_loc = parse_foreign_location(loc_raw)
        if not parsed_loc:
            continue

        ville, pays, drapeau, region = parsed_loc

        lists_text = " ".join(
            f"{item.get('text', '')} {strip_html(item.get('content', ''))}"
            for item in (post.get("lists") or [])
        )
        description = f"{post.get('descriptionPlain') or ''} {lists_text}".strip()
        dept_name = f"{categories.get('department') or ''} {categories.get('team') or ''}"

        structured_comp = ""
        sal = post.get("salaryRange")
        if isinstance(sal, dict) and sal.get("min") and sal.get("currency"):
            cur = sal["currency"]
            interval = (sal.get("interval") or "").lower()
            unit = "/ mois" if "month" in interval else ("/ h" if "hour" in interval else "")
            if unit:
                structured_comp = f"{int(sal['min'])} {cur} {unit}".strip()

        domaine = classify_domain(title, dept_name, description, company_name)
        duree_cat, duree = extract_duration(title, description, pays)
        remuneration = extract_remuneration(description, structured_comp)
        workplace_hint = post.get("workplaceType") or ""
        conv_fr, visa_ok, remote_ok = detect_badges(title, loc_raw, description, pays, workplace_hint)
        date_label, sort_ts = format_publication_date(post.get("createdAt"))

        short_id = str(post.get("id") or "")[:10]
        offer = {
            "id": f"lv-{slug}-{short_id}",
            "titre": title,
            "entreprise": company_name,
            "ville": ville,
            "pays": pays,
            "region": region,
            "drapeau": drapeau,
            "domaine": domaine,
            "dureeCategorie": duree_cat,
            "duree": duree,
            "remuneration": remuneration,
            "conventionFr": conv_fr,
            "visaFacilite": visa_ok,
            "teletravailPartiel": remote_ok,
            "datePublication": date_label,
            "url": post.get("hostedUrl") or post.get("applyUrl") or "",
        }
        if offer["url"]:
            results.append((offer, sort_ts))

    return results


def fetch_ashby(company: dict[str, str]) -> list[tuple[dict[str, Any], float]]:
    slug = company["slug"]
    company_name = company["name"]
    url = f"https://api.ashbyhq.com/posting-api/job-board/{slug}?includeCompensation=true"

    resp = requests.get(url, headers=HEADERS, timeout=REQUEST_TIMEOUT_SEC)
    resp.raise_for_status()
    jobs = resp.json().get("jobs", [])

    results: list[tuple[dict[str, Any], float]] = []
    for job in jobs:
        if job.get("isListed") is False:
            continue

        title = (job.get("title") or "").strip()
        emp_type = str(job.get("employmentType") or "")
        if not is_internship_title(title, emp_type):
            continue

        sec_locs = [
            sec.get("location") or ""
            for sec in (job.get("secondaryLocations") or [])
            if isinstance(sec, dict)
        ]
        loc_raw = "; ".join([job.get("location") or "", *sec_locs]).strip("; ")
        parsed_loc = parse_foreign_location(loc_raw)
        if not parsed_loc:
            continue

        ville, pays, drapeau, region = parsed_loc
        description = job.get("descriptionPlain") or strip_html(job.get("descriptionHtml") or "")
        dept_name = f"{job.get('department') or ''} {job.get('team') or ''}"

        comp = job.get("compensation") or {}
        structured_comp = ""
        summary = comp.get("compensationTierSummary") or ""
        if summary:
            structured_comp = extract_remuneration(summary)

        domaine = classify_domain(title, dept_name, description, company_name)
        duree_cat, duree = extract_duration(title, description, pays)
        remuneration = extract_remuneration(description, structured_comp)
        workplace_hint = f"{job.get('workplaceType') or ''} {'remote' if job.get('isRemote') else ''}"
        conv_fr, visa_ok, remote_ok = detect_badges(title, loc_raw, description, pays, workplace_hint)
        date_label, sort_ts = format_publication_date(job.get("publishedAt"))

        short_id = str(job.get("id") or "")[:10]
        offer = {
            "id": f"ab-{slug}-{short_id}",
            "titre": title,
            "entreprise": company_name,
            "ville": ville,
            "pays": pays,
            "region": region,
            "drapeau": drapeau,
            "domaine": domaine,
            "dureeCategorie": duree_cat,
            "duree": duree,
            "remuneration": remuneration,
            "conventionFr": conv_fr,
            "visaFacilite": visa_ok,
            "teletravailPartiel": remote_ok,
            "datePublication": date_label,
            "url": job.get("jobUrl") or job.get("applyUrl") or "",
        }
        if offer["url"]:
            results.append((offer, sort_ts))

    return results


def fetch_smartrecruiters(company: dict[str, str]) -> list[tuple[dict[str, Any], float]]:
    """
    Interroge l'API publique SmartRecruiters (q=intern & q=stage), filtre les stages
    hors France, sélectionne les meilleures offres (priorité Asie & Afrique) puis
    récupère le détail JSON uniquement pour les offres retenues afin de rester ultra-rapide.
    """
    slug = company["slug"]
    company_name = company["name"]
    base_url = f"https://api.smartrecruiters.com/v1/companies/{slug}/postings"

    raw_by_id: dict[str, dict[str, Any]] = {}
    sr_queries: list[dict[str, Any]] = [
        {"q": "intern", "limit": 100},
        {"q": "stage", "limit": 100},
        {"q": "stagiaire", "limit": 100},
        {"q": "pfe", "limit": 100},
        {"q": "vacationer", "limit": 100},
        {"q": "实习", "limit": 100},
        {"q": "intern", "country": "cn", "limit": 100},
    ]
    for idx, query_params in enumerate(sr_queries):
        resp = requests.get(
            base_url,
            params=query_params,
            headers=HEADERS,
            timeout=REQUEST_TIMEOUT_SEC,
        )
        if idx == 0:
            resp.raise_for_status()
        elif not resp.ok:
            continue

        payload = resp.json()
        items = list(payload.get("content") or [])

        # Si plus de 100 résultats (ex. grands groupes où la page 1 est dominée par la France),
        # on récupère la page suivante pour capter les offres en Asie & Afrique.
        query_term = query_params.get("q")
        if (
            payload.get("totalFound", 0) > 100
            and query_term in {"intern", "stage"}
            and "country" not in query_params
        ):
            resp_p2 = requests.get(
                base_url,
                params={"q": query_term, "limit": 100, "offset": 100},
                headers=HEADERS,
                timeout=REQUEST_TIMEOUT_SEC,
            )
            if resp_p2.ok:
                items.extend(resp_p2.json().get("content") or [])

        for item in items:
            pid = str(item.get("id") or "").strip()
            if pid and pid not in raw_by_id:
                raw_by_id[pid] = item

    preliminary: list[tuple[dict[str, Any], float, str]] = []
    for pid, item in raw_by_id.items():
        title = (item.get("name") or "").strip()
        emp_obj = item.get("typeOfEmployment") or {}
        emp_type = f"{emp_obj.get('id') or ''} {emp_obj.get('label') or ''}"
        if not is_internship_title(title, emp_type):
            continue

        loc_obj = item.get("location") or {}
        iso_country = (loc_obj.get("country") or "").strip().lower()
        city_raw = (loc_obj.get("city") or "").strip()
        region_raw = (loc_obj.get("region") or "").strip()
        loc_combined = ", ".join(p for p in (city_raw, region_raw) if p)

        parsed_loc = parse_foreign_location(loc_combined, iso_country=iso_country)
        if not parsed_loc:
            continue

        ville, pays, drapeau, region = parsed_loc
        dept_label = str((item.get("department") or {}).get("label") or "")
        date_label, sort_ts = format_publication_date(item.get("releasedDate"))

        comp_identifier = str((item.get("company") or {}).get("identifier") or slug)
        fallback_url = f"https://jobs.smartrecruiters.com/{comp_identifier}/{pid}"

        draft_offer = {
            "id": f"sr-{slug.lower()}-{pid}",
            "titre": title,
            "entreprise": company_name,
            "ville": ville,
            "pays": pays,
            "region": region,
            "drapeau": drapeau,
            "domaine": classify_domain(title, dept_label, "", company_name),
            "dureeCategorie": "4-6 mois",
            "duree": "Non précisé",
            "remuneration": "",
            "conventionFr": pays in CONVENTION_FRIENDLY_COUNTRIES,
            "visaFacilite": False,
            "teletravailPartiel": bool(loc_obj.get("remote")),
            "datePublication": date_label,
            "url": fallback_url,
            "_dept": dept_label,
            "_loc_raw": loc_combined,
            "_remote_flag": bool(loc_obj.get("remote")),
        }
        preliminary.append((draft_offer, sort_ts, pid))

    # Pré-sélection équilibrée (priorité Asie & Afrique) pour limiter les appels de détail
    prelim_pairs = [(o, ts) for o, ts, _ in preliminary]
    shortlisted = cap_company_offers(prelim_pairs, limit=MAX_OFFERS_PER_COMPANY)

    enriched: list[tuple[dict[str, Any], float]] = []
    for offer, sort_ts in shortlisted:
        pid = offer["id"].split("-")[-1]
        dept_label = offer.pop("_dept", "")
        loc_raw = offer.pop("_loc_raw", "")
        remote_flag = offer.pop("_remote_flag", False)

        description = ""
        try:
            det_resp = requests.get(
                f"{base_url}/{pid}",
                headers=HEADERS,
                timeout=REQUEST_TIMEOUT_SEC,
            )
            if det_resp.ok:
                det = det_resp.json()
                posting_url = det.get("postingUrl") or det.get("applyUrl")
                if posting_url:
                    offer["url"] = posting_url

                sections = (det.get("jobAd") or {}).get("sections") or {}
                parts = [
                    strip_html((sections.get(sec_key) or {}).get("text") or "")
                    for sec_key in ("jobDescription", "qualifications", "additionalInformation")
                ]
                description = " ".join(p for p in parts if p).strip()
        except requests.RequestException:
            description = ""

        pays = offer["pays"]
        offer["domaine"] = classify_domain(offer["titre"], dept_label, description, company_name)
        duree_cat, duree = extract_duration(offer["titre"], description, pays)
        offer["dureeCategorie"] = duree_cat
        offer["duree"] = duree
        offer["remuneration"] = extract_remuneration(description)

        workplace_hint = "remote" if remote_flag else ""
        conv_fr, visa_ok, remote_ok = detect_badges(
            offer["titre"], loc_raw, description, pays, workplace_hint
        )
        offer["conventionFr"] = conv_fr
        offer["visaFacilite"] = visa_ok
        offer["teletravailPartiel"] = remote_ok or remote_flag

        enriched.append((offer, sort_ts))

    return enriched


WORKABLE_HEADERS = {
    "User-Agent": LINKCHECK_HEADERS["User-Agent"],
    "Accept": "application/json, text/plain, */*",
    "Referer": "https://apply.workable.com/",
}


def _fetch_workable_v3_jobs(slug: str) -> list[dict[str, Any]]:
    """Fallback sur l'endpoint public Workable v3 lorsque le widget v1 renvoie HTTP 429."""
    v3_url = f"https://apply.workable.com/api/v3/accounts/{slug}/jobs"
    normalized_jobs: list[dict[str, Any]] = []
    next_token: str | None = None

    for _ in range(20):
        payload: dict[str, Any] = {
            "query": "",
            "location": [],
            "department": [],
            "worktype": [],
            "remote": [],
        }
        if next_token:
            payload["token"] = next_token

        r_v3 = requests.post(v3_url, json=payload, headers=WORKABLE_HEADERS, timeout=ATS_NEW_TIMEOUT_SEC)
        r_v3.raise_for_status()
        data = r_v3.json() or {}
        for item in data.get("results") or []:
            loc = item.get("location") or {}
            dept_raw = item.get("department")
            dept_str = " ".join(str(x) for x in dept_raw) if isinstance(dept_raw, list) else str(dept_raw or "")
            shortcode = str(item.get("shortcode") or "").strip()
            normalized_jobs.append(
                {
                    "title": item.get("title") or "",
                    "shortcode": shortcode,
                    "employment_type": item.get("type") or "",
                    "telecommuting": bool(item.get("remote")) or item.get("workplace") in {"remote", "hybrid"},
                    "department": dept_str,
                    "url": f"https://apply.workable.com/j/{shortcode}" if shortcode else "",
                    "published_on": item.get("published") or "",
                    "country": loc.get("country") or "",
                    "city": loc.get("city") or "",
                    "state": loc.get("region") or "",
                    "locations": item.get("locations") or [],
                }
            )
        next_token = data.get("nextPage")
        if not next_token:
            break

    return normalized_jobs


def fetch_workable(company: dict[str, str]) -> list[tuple[dict[str, Any], float]]:
    """Interroge l'API publique Workable (widget v1 avec bascule v3 anti-429) et filtre les stages hors France."""
    slug = company["slug"]
    company_name = company["name"]
    url = f"https://apply.workable.com/api/v1/widget/accounts/{slug}"

    resp = requests.get(url, headers=HEADERS, timeout=ATS_NEW_TIMEOUT_SEC)
    if resp.status_code == 429:
        jobs = _fetch_workable_v3_jobs(slug)
    else:
        resp.raise_for_status()
        jobs = (resp.json() or {}).get("jobs") or []

    results: list[tuple[dict[str, Any], float]] = []
    for job in jobs:
        title = strip_html(job.get("title") or "").strip()
        emp_type = str(job.get("employment_type") or "")
        if not is_internship_title(title, emp_type):
            continue

        city_raw = (job.get("city") or "").strip()
        state_raw = (job.get("state") or "").strip()
        country_raw = (job.get("country") or "").strip()
        locations = job.get("locations") or []

        iso_country = ""
        loc_chunks: list[str] = []
        if isinstance(locations, list) and locations:
            country_codes = {
                str(loc.get("countryCode") or "").strip().lower()
                for loc in locations
                if isinstance(loc, dict) and loc.get("countryCode")
            }
            if len(country_codes) == 1:
                iso_country = next(iter(country_codes))
            for loc in locations:
                if not isinstance(loc, dict):
                    continue
                chunk = ", ".join(
                    p
                    for p in (
                        str(loc.get("city") or "").strip(),
                        str(loc.get("region") or "").strip(),
                        str(loc.get("country") or "").strip(),
                    )
                    if p
                )
                if chunk:
                    loc_chunks.append(chunk)

        loc_raw = "; ".join(loc_chunks) if loc_chunks else ", ".join(p for p in (city_raw, state_raw, country_raw) if p)
        parsed_loc = parse_foreign_location(loc_raw, iso_country=iso_country)
        if not parsed_loc:
            continue

        ville, pays, drapeau, region = parsed_loc
        dept_name = f"{job.get('department') or ''} {job.get('function') or ''} {job.get('industry') or ''}".strip()
        description = strip_html(job.get("description") or "")

        domaine = classify_domain(title, dept_name, description, company_name)
        duree_cat, duree = extract_duration(title, description, pays)
        remuneration = extract_remuneration(description)
        workplace_hint = "remote" if job.get("telecommuting") else ""
        conv_fr, visa_ok, remote_ok = detect_badges(title, loc_raw, description, pays, workplace_hint)
        date_label, sort_ts = format_publication_date(job.get("published_on") or job.get("created_at"))

        job_url = str(job.get("url") or job.get("shortlink") or job.get("application_url") or "").strip()
        shortcode = str(job.get("shortcode") or job.get("code") or "").strip()
        if not shortcode and job_url:
            shortcode = job_url.rstrip("/").split("/")[-1]
        if not job_url or not shortcode:
            continue

        offer = {
            "id": f"wk-{slug.lower()}-{shortcode}",
            "source": "workable",
            "titre": title,
            "entreprise": company_name,
            "ville": ville,
            "pays": pays,
            "region": region,
            "drapeau": drapeau,
            "domaine": domaine,
            "dureeCategorie": duree_cat,
            "duree": duree,
            "remuneration": remuneration,
            "conventionFr": conv_fr,
            "visaFacilite": visa_ok,
            "teletravailPartiel": remote_ok or bool(job.get("telecommuting")),
            "datePublication": date_label,
            "url": job_url,
        }
        results.append((offer, sort_ts))

    return results


def fetch_recruitee(company: dict[str, str]) -> list[tuple[dict[str, Any], float]]:
    """Interroge l'API publique Recruitee et filtre les stages hors France."""
    slug = company["slug"]
    company_name = company["name"]
    url = f"https://{slug}.recruitee.com/api/offers/"

    resp = requests.get(url, headers=HEADERS, timeout=ATS_NEW_TIMEOUT_SEC)
    resp.raise_for_status()
    offers_raw = (resp.json() or {}).get("offers") or []

    results: list[tuple[dict[str, Any], float]] = []
    for item in offers_raw:
        title = strip_html(item.get("title") or "").strip()
        emp_type = str(item.get("employment_type_code") or "")
        if not is_internship_title(title, emp_type):
            continue

        city_raw = (item.get("city") or "").strip()
        country_raw = (item.get("country") or "").strip()
        iso_country = (item.get("country_code") or "").strip().lower()

        if not city_raw and not country_raw and isinstance(item.get("locations"), list):
            loc_items = [loc for loc in item["locations"] if isinstance(loc, dict)]
            if loc_items:
                city_raw = str(loc_items[0].get("city") or "").strip()
                country_raw = str(loc_items[0].get("country") or "").strip()
                if not iso_country:
                    iso_country = str(loc_items[0].get("country_code") or "").strip().lower()

        loc_raw = ", ".join(p for p in (city_raw, country_raw) if p)
        parsed_loc = parse_foreign_location(loc_raw, iso_country=iso_country)
        if not parsed_loc:
            continue

        ville, pays, drapeau, region = parsed_loc
        dept_name = f"{item.get('department') or ''} {item.get('category_code') or ''}".strip()
        description = strip_html(
            f"{item.get('description') or ''} {item.get('requirements') or ''} {item.get('sharing_description') or ''}"
        )

        domaine = classify_domain(title, dept_name, description, company_name)
        duree_cat, duree = extract_duration(title, description, pays)
        remuneration = extract_remuneration(description)
        is_remote_or_hybrid = bool(item.get("remote") or item.get("hybrid"))
        workplace_hint = "remote" if item.get("remote") else ("hybrid" if item.get("hybrid") else "")
        conv_fr, visa_ok, remote_ok = detect_badges(title, loc_raw, description, pays, workplace_hint)
        date_label, sort_ts = format_publication_date(
            item.get("created_at") or item.get("published_at") or item.get("updated_at")
        )

        careers_url = str(item.get("careers_url") or "").strip()
        offer_id = str(item.get("id") or item.get("slug") or item.get("position") or "").strip()
        if not careers_url or not offer_id:
            continue

        offer = {
            "id": f"rc-{slug.lower()}-{offer_id}",
            "source": "recruitee",
            "titre": title,
            "entreprise": company_name,
            "ville": ville,
            "pays": pays,
            "region": region,
            "drapeau": drapeau,
            "domaine": domaine,
            "dureeCategorie": duree_cat,
            "duree": duree,
            "remuneration": remuneration,
            "conventionFr": conv_fr,
            "visaFacilite": visa_ok,
            "teletravailPartiel": remote_ok or is_remote_or_hybrid,
            "datePublication": date_label,
            "url": careers_url,
        }
        results.append((offer, sort_ts))

    return results


def is_adzuna_offer(offer: dict[str, Any]) -> bool:
    """Identifie une offre provenant d'Adzuna via son marqueur source, son URL ou son ID."""
    source = str(offer.get("source") or "").strip().lower()
    url = str(offer.get("url") or "").lower()
    offer_id = str(offer.get("id") or "").lower()
    return source == "adzuna" or "adzuna" in url or offer_id.startswith("adz-")


def should_refresh_adzuna(now_utc: datetime | None = None) -> tuple[bool, str]:
    """
    N'autorise l'appel à l'API Adzuna que le lundi (weekday=0), le jeudi (weekday=3),
    ou lorsque FORCE_ADZUNA=1 est défini.
    """
    if os.environ.get("FORCE_ADZUNA", "").strip() == "1":
        return True, "FORCE_ADZUNA=1"

    weekday = (now_utc or datetime.now(timezone.utc)).weekday()
    if weekday == 0:
        return True, "lundi (UTC)"
    if weekday == 3:
        return True, "jeudi (UTC)"
    return False, f"hors créneau lundi/jeudi (weekday={weekday})"


def fetch_adzuna_all() -> tuple[list[tuple[dict[str, Any], float]], bool]:
    """
    Interroge l'API publique gratuite Adzuna pour récupérer des offres de stages
    dans des PME et startups internationales sur les pays configurés.
    Ignore proprement la collecte si ADZUNA_APP_ID / ADZUNA_APP_KEY sont absentes.
    Retourne (offres_avec_ts, had_error).
    """
    app_id = os.environ.get("ADZUNA_APP_ID", "").strip()
    app_key = os.environ.get("ADZUNA_APP_KEY", "").strip()

    missing_vars = [
        name
        for name, val in (("ADZUNA_APP_ID", app_id), ("ADZUNA_APP_KEY", app_key))
        if not val
    ]
    if missing_vars:
        print(
            f"[Adzuna] Variable(s) manquante(s) ({', '.join(missing_vars)}) — collecte Adzuna ignorée."
        )
        return [], True

    print(
        f"\n[Adzuna] Clés détectées (APP_ID={len(app_id)} car., APP_KEY={len(app_key)} car.) "
        f"— collecte PME/Startups sur {len(ADZUNA_COUNTRIES)} pays..."
    )
    results: list[tuple[dict[str, Any], float]] = []
    had_error = False

    for idx, cc in enumerate(ADZUNA_COUNTRIES):
        endpoint = f"https://api.adzuna.com/v1/api/jobs/{cc}/search/1"
        title_queries = ["intern", "vacation", "learnership"] if cc == "za" else ["internship"]
        seen_za_ids: set[str] = set()
        country_count = 0

        for q_idx, title_term in enumerate(title_queries):
            if cc == "za" and q_idx > 0 and country_count >= 10:
                break

            params = {
                "app_id": app_id,
                "app_key": app_key,
                "title_only": title_term,
                "results_per_page": ADZUNA_RESULTS_PER_PAGE,
                "sort_by": "date",
                "content-type": "application/json",
            }

            try:
                resp = requests.get(endpoint, params=params, headers=HEADERS, timeout=REQUEST_TIMEOUT_SEC)
                resp.raise_for_status()
                jobs = resp.json().get("results") or []

                query_kept = 0
                for job in jobs:
                    title = strip_html(job.get("title") or "")
                    contract_hint = f"{job.get('contract_type') or ''} {job.get('contract_time') or ''}".strip()
                    if not is_internship_title(title, contract_hint):
                        continue

                    company_name = strip_html(((job.get("company") or {}).get("display_name") or "")).strip()
                    redirect_url = str(job.get("redirect_url") or "").strip()
                    job_id = str(job.get("id") or "").strip()
                    if not company_name or company_name.lower() in FAKE_TEST_COMPANIES or not redirect_url or not job_id:
                        continue
                    if job_id in seen_za_ids:
                        continue

                    loc_raw = str((job.get("location") or {}).get("display_name") or "").strip()
                    parsed_loc = None
                    if not loc_raw or loc_raw.lower() in GENERIC_COUNTRY_CITY_NAMES:
                        parsed_loc = _extract_known_city_from_title(title)
                    if not parsed_loc:
                        parsed_loc = parse_foreign_location(loc_raw, iso_country=cc)
                    if not parsed_loc and cc == "za":
                        fallback_city = loc_raw.split(",")[0].strip() if loc_raw else "Afrique du Sud"
                        if fallback_city.lower() in GENERIC_COUNTRY_CITY_NAMES:
                            fallback_city = "Afrique du Sud"
                        parsed_loc = (
                            fallback_city or "Afrique du Sud",
                            "Afrique du Sud",
                            COUNTRY_FLAGS["Afrique du Sud"],
                            "Afrique",
                        )
                    if not parsed_loc:
                        continue

                    ville, pays, drapeau, region = parsed_loc
                    description = strip_html(job.get("description") or "")
                    cat_label = str((job.get("category") or {}).get("label") or "")

                    domaine = classify_domain(title, cat_label, description, company_name)
                    duree_cat, duree = extract_duration(title, description, pays)
                    remuneration = extract_remuneration(description)
                    conv_fr, visa_ok, remote_ok = detect_badges(title, loc_raw, description, pays)
                    date_label, sort_ts = format_publication_date(job.get("created"))

                    offer = {
                        "id": f"adz-{cc}-{job_id}",
                        "source": "adzuna",
                        "titre": title,
                        "entreprise": company_name,
                        "ville": ville,
                        "pays": pays,
                        "region": region,
                        "drapeau": drapeau,
                        "domaine": domaine,
                        "dureeCategorie": duree_cat,
                        "duree": duree,
                        "remuneration": remuneration,
                        "conventionFr": conv_fr,
                        "visaFacilite": visa_ok,
                        "teletravailPartiel": remote_ok,
                        "datePublication": date_label,
                        "url": redirect_url,
                    }
                    seen_za_ids.add(job_id)
                    results.append((offer, sort_ts))
                    country_count += 1
                    query_kept += 1

                print(f"  [Adzuna] {cc} ({title_term}) -> HTTP {resp.status_code} ({query_kept} offres)")
            except requests.HTTPError as exc:
                had_error = True
                status = exc.response.status_code if exc.response is not None else "?"
                quota_tag = " [QUOTA / RATE LIMIT]" if status == 429 else ""
                body = ""
                if exc.response is not None and exc.response.text:
                    body = re.sub(r"\s+", " ", exc.response.text).strip()[:250]
                print(
                    f"  [Adzuna] {cc} ({title_term}) -> HTTP {status}{quota_tag} (0 offres) — détail : {body or 'aucun détail'}"
                )
            except requests.RequestException as exc:
                had_error = True
                err_msg = str(exc).replace(app_id, "***").replace(app_key, "***")
                print(f"  [Adzuna] {cc} ({title_term}) -> ERREUR RÉSEAU — {type(exc).__name__}: {err_msg}")
            except Exception as exc:  # noqa: BLE001
                had_error = True
                err_msg = str(exc).replace(app_id, "***").replace(app_key, "***")
                print(f"  [Adzuna] {cc} ({title_term}) -> ERREUR — {type(exc).__name__}: {err_msg}")

            if cc == "za" and q_idx < len(title_queries) - 1 and country_count < 10:
                time.sleep(ADZUNA_SLEEP_SEC)

        if idx < len(ADZUNA_COUNTRIES) - 1:
            time.sleep(ADZUNA_SLEEP_SEC)

    return results, had_error


def is_emploitic_offer(offer: dict[str, Any]) -> bool:
    """Identifie une offre provenant d'Emploitic (Algérie) via sa source, son URL ou son ID."""
    source = str(offer.get("source") or "").strip().lower()
    url = str(offer.get("url") or "").lower()
    offer_id = str(offer.get("id") or "").lower()
    return source == "emploitic" or "emploitic.com" in url or offer_id.startswith("dz-emp-")


EMPLOITIC_STAGE_TITLE_RE = re.compile(
    r"\b(?:stage|stagiaires?|stagaires?|pfe|projet\s+de\s+fin\s+d['’]?[eé]tudes|"
    r"fin\s+d['’]?[eé]tudes|interns?|internship)\b",
    re.I,
)
EMPLOITIC_SENIOR_LEVEL_RE = re.compile(
    r"confirm[eé]|exp[eé]riment[eé]|cadre\s+dirigeant|manager|responsable\s+d[eé]partement",
    re.I,
)
EMPLOITIC_NEXT_DATA_RE = re.compile(
    r'<script[^>]+id=["\']__NEXT_DATA__["\'][^>]*>(.*?)</script>',
    re.S | re.I,
)


def fetch_emploitic_algeria() -> tuple[list[tuple[dict[str, Any], float]], bool]:
    """
    Collecte les offres de stages et PFE en Algérie sur Emploitic via le JSON SSR
    embarqué dans __NEXT_DATA__ (sans dépendance BeautifulSoup).
    Retourne (offres_avec_ts, had_error).
    """
    base_url = "https://emploitic.com"
    queries = ["q-stage", "q-pfe", "q-stagiaire"]
    max_pages_per_query = 3
    timeout_pair = (4, 8)
    browser_headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
    }

    print("\n[Emploitic DZ] Collecte des stages / PFE en Algérie...")
    results: list[tuple[dict[str, Any], float]] = []
    seen_item_ids: set[str] = set()
    had_error = False

    for query in queries:
        query_kept = 0
        page = 1
        while page <= max_pages_per_query:
            page_url = f"{base_url}/offres-d-emploi/{query}" + (f"?page={page}" if page > 1 else "")
            try:
                resp = requests.get(page_url, headers=browser_headers, timeout=timeout_pair)
                resp.raise_for_status()
                html_text = resp.text or ""

                match = EMPLOITIC_NEXT_DATA_RE.search(html_text)
                if not match:
                    had_error = True
                    print(f"  [Emploitic DZ] {query} p{page} -> __NEXT_DATA__ introuvable (HTTP {resp.status_code})")
                    break

                payload = json.loads(match.group(1))
                page_props = ((payload.get("props") or {}).get("pageProps") or {})
                items = page_props.get("data") or []
                total_pages = int(page_props.get("totalPages") or 1)

                for item in items:
                    if not isinstance(item, dict):
                        continue
                    item_id = str(item.get("id") or "").strip()
                    alias = str(item.get("alias") or "").strip()
                    title = strip_html(item.get("title") or "").strip()
                    if not item_id or not alias or not title or item_id in seen_item_ids:
                        continue

                    contract_labels = [
                        str(c.get("label") or "").strip()
                        for c in (item.get("contractType") or [])
                        if isinstance(c, dict) and c.get("label")
                    ]
                    level_labels = [
                        str(lv.get("label") or "").strip()
                        for lv in (item.get("jobLevel") or [])
                        if isinstance(lv, dict) and lv.get("label")
                    ]
                    contract_text = " ".join(contract_labels)
                    level_text = " ".join(level_labels)

                    # Exclure strictement les CDI et les postes "interne" (Auditeur interne, Commercial interne, etc.)
                    if re.search(r"\bcdi\b", contract_text, re.I):
                        continue
                    if re.search(r"\binterne\b", title, re.I):
                        continue
                    if INTERN_TITLE_NEGATIVE_RE.search(title):
                        continue

                    title_is_stage = bool(
                        is_internship_title(title, contract_text)
                        or EMPLOITIC_STAGE_TITLE_RE.search(title)
                    )
                    meta_is_stage = bool(
                        re.search(r"\bstage\b", contract_text, re.I)
                        or re.search(r"\bstagiaire\b", level_text, re.I)
                    )
                    if not title_is_stage and not meta_is_stage:
                        continue
                    if EMPLOITIC_SENIOR_LEVEL_RE.search(level_text) and not title_is_stage:
                        continue

                    # Résolution de l'URL canonique exacte depuis le HTML de la page
                    href_match = re.search(
                        r'href="(/(?:entreprises/[^"/]+/)?offres-d-emploi/[^"]*' + re.escape(alias) + r')"',
                        html_text,
                    )
                    offer_url = (
                        f"{base_url}{href_match.group(1)}"
                        if href_match
                        else f"{base_url}/offres-d-emploi/{alias}"
                    )

                    # Localisation Algérie normalisée
                    loc_list = [loc for loc in (item.get("location") or []) if isinstance(loc, dict)]
                    loc_label = ", ".join(
                        str(loc.get("label") or "").strip()
                        for loc in loc_list
                        if loc.get("label")
                    )
                    parsed_loc = parse_foreign_location(loc_label, iso_country="dz") if loc_label else None
                    if parsed_loc and parsed_loc[1] == "Algérie":
                        ville, pays, drapeau, region = parsed_loc
                    else:
                        meta_city = ""
                        if loc_list:
                            meta_fr = str(((loc_list[0].get("metadata") or {}).get("name:fr") or "")).strip()
                            if meta_fr and meta_fr.lower() not in {"algérie", "algeria"}:
                                meta_city = meta_fr
                            elif loc_label:
                                first_part = loc_label.split(",")[0].strip()
                                if first_part and first_part.lower() not in {"algérie", "algeria"}:
                                    meta_city = first_part
                        ville = meta_city or "Alger"
                        pays = "Algérie"
                        drapeau = COUNTRY_FLAGS["Algérie"]
                        region = "Afrique"

                    company_obj = item.get("company") if isinstance(item.get("company"), dict) else {}
                    sector_label = str(((company_obj.get("sector") or {}).get("label") or "")).strip()
                    raw_company_name = str(company_obj.get("name") or "").strip()
                    if item.get("isAnonymous") or not raw_company_name:
                        company_name = (
                            f"Entreprise confidentielle ({sector_label})"
                            if sector_label
                            else "Entreprise confidentielle (Emploitic)"
                        )
                    else:
                        company_name = raw_company_name

                    description = strip_html(item.get("description") or "")
                    domaine = classify_domain(title, sector_label, description, company_name)
                    if domaine == "Tech":
                        domaine = "Informatique"

                    duree_cat, duree = extract_duration(title, description, pays)
                    remuneration = extract_remuneration(f"{title} {description}")
                    work_mode = str(item.get("workMode") or "").strip().lower()
                    workplace_hint = (
                        "remote" if work_mode == "remote" else ("hybrid" if work_mode == "hybrid" else "")
                    )
                    conv_fr, visa_ok, remote_ok = detect_badges(
                        title, loc_label, description, pays, workplace_hint
                    )
                    date_label, sort_ts = format_publication_date(item.get("publishedAt"))

                    offer = {
                        "id": f"dz-emp-{item_id[:12]}",
                        "source": "emploitic",
                        "titre": title,
                        "entreprise": company_name,
                        "ville": ville,
                        "pays": pays,
                        "region": region,
                        "drapeau": drapeau,
                        "domaine": domaine,
                        "dureeCategorie": duree_cat,
                        "duree": duree,
                        "remuneration": remuneration,
                        "conventionFr": conv_fr,
                        "visaFacilite": visa_ok,
                        "teletravailPartiel": remote_ok or work_mode in {"remote", "hybrid"},
                        "datePublication": date_label,
                        "url": offer_url,
                    }
                    seen_item_ids.add(item_id)
                    results.append((offer, sort_ts))
                    query_kept += 1

                if page >= total_pages:
                    break
                page += 1
            except requests.HTTPError as exc:
                had_error = True
                status = exc.response.status_code if exc.response is not None else "?"
                print(f"  [Emploitic DZ] {query} p{page} -> HTTP {status}")
                break
            except (requests.RequestException, json.JSONDecodeError, ValueError) as exc:
                had_error = True
                print(f"  [Emploitic DZ] {query} p{page} -> erreur : {type(exc).__name__}: {exc}")
                break
            except Exception as exc:  # noqa: BLE001
                had_error = True
                print(f"  [Emploitic DZ] {query} p{page} -> erreur inattendue : {type(exc).__name__}: {exc}")
                break

        print(f"  [Emploitic DZ] {query} -> {query_kept} stage(s) retenu(s)")

    return results, had_error


# =============================================================================
# SÉLECTION ÉQUILIBRÉE (PRIORITÉ ASIE & AFRIQUE), FUSION & ÉCRITURE JSON
# =============================================================================

REGION_PRIORITY_SCORE: dict[str, int] = {
    "Asie": 3,
    "Afrique": 3,
    "Océanie": 3,
    "Moyen-Orient": 2,
    "Europe": 1,
    "Amérique Latine": 1,
    "Amérique du Nord": 0,
}


def cap_company_offers(
    offers_with_ts: list[tuple[dict[str, Any], float]],
    limit: int = MAX_OFFERS_PER_COMPANY,
) -> list[tuple[dict[str, Any], float]]:
    """
    Sélectionne jusqu'à `limit` offres par entreprise en donnant la priorité aux offres
    situées en Asie / Afrique / Moyen-Orient et à la diversité (pays, domaine).
    """
    sorted_items = sorted(
        offers_with_ts,
        key=lambda item: (REGION_PRIORITY_SCORE.get(item[0].get("region", ""), 0), item[1]),
        reverse=True,
    )
    if len(sorted_items) <= limit:
        return sorted_items

    selected: list[tuple[dict[str, Any], float]] = []
    seen_pairs: set[tuple[str, str]] = set()
    overflow: list[tuple[dict[str, Any], float]] = []

    for offer, ts in sorted_items:
        pair = (offer["pays"], offer["domaine"])
        if pair not in seen_pairs and len(selected) < limit:
            selected.append((offer, ts))
            seen_pairs.add(pair)
        else:
            overflow.append((offer, ts))

    for item in overflow:
        if len(selected) >= limit:
            break
        selected.append(item)

    return selected


def load_json_list(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    try:
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
    except (OSError, json.JSONDecodeError) as exc:
        print(f"[WARN] Impossible de lire {path.name} ({exc}) — fichier ignoré.")
        return []
    return data if isinstance(data, list) else []


def normalize_offer_signature(offer: dict[str, Any]) -> tuple[str, str, str]:
    """Signature normalisée (entreprise, titre, pays) pour dédupliquer entre ATS et Adzuna."""
    company = re.sub(r"\W+", " ", str(offer.get("entreprise") or "").lower()).strip()
    title = re.sub(r"\W+", " ", str(offer.get("titre") or "").lower()).strip()
    country = str(offer.get("pays") or "").lower().strip()
    return (company, title, country)


def is_url_alive(url: str) -> bool:
    """
    Vérifie qu'une URL d'offre ne renvoie pas 404 ou 410 (ni redirection vers une page 404/job-closed).
    En cas de timeout, erreur réseau ou blocage anti-bot (403/429), retourne True par sécurité.
    """
    clean_url = (url or "").strip()
    if not clean_url:
        return False

    try:
        resp = requests.head(
            clean_url,
            allow_redirects=True,
            timeout=LINKCHECK_TIMEOUT_SEC,
            headers=LINKCHECK_HEADERS,
        )
        status_code = resp.status_code
        final_url = resp.url or clean_url

        # Certains serveurs (ex. Pinterest Careers) renvoient 405, 403 ou même un faux 404 sur HEAD
        # tout en répondant 200 sur GET : on confirme donc via un GET streamé immédiatement fermé.
        if status_code in {405, 403, 404, 410}:
            get_resp = requests.get(
                clean_url,
                allow_redirects=True,
                timeout=LINKCHECK_TIMEOUT_SEC,
                headers=LINKCHECK_HEADERS,
                stream=True,
            )
            try:
                status_code = get_resp.status_code
                final_url = get_resp.url or clean_url
            finally:
                get_resp.close()

        if status_code in {403, 429}:
            return True

        if status_code in {404, 410}:
            return False

        final_path = urlparse(final_url).path or ""
        if DEAD_URL_PATH_RE.search(final_path):
            return False

        return True
    except requests.RequestException:
        return True
    except Exception:  # noqa: BLE001
        return True


def filter_alive_offers(offers: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Vérifie toutes les offres en parallèle et supprime les liens morts (404 / 410)."""
    total = len(offers)
    if total == 0:
        print("[LinkCheck] 0 liens morts (404/410) supprimés sur 0 offres")
        return offers

    t0 = time.perf_counter()
    urls = [str(offer.get("url") or "") for offer in offers]

    with ThreadPoolExecutor(max_workers=LINKCHECK_MAX_WORKERS) as executor:
        alive_flags = list(executor.map(is_url_alive, urls))

    alive_offers: list[dict[str, Any]] = []
    dead_offers: list[dict[str, Any]] = []
    for offer, is_alive in zip(offers, alive_flags):
        if is_alive:
            alive_offers.append(offer)
        else:
            dead_offers.append(offer)

    elapsed = time.perf_counter() - t0
    print(f"\n[LinkCheck] {len(dead_offers)} liens morts (404/410) supprimés sur {total} offres ({elapsed:.1f}s)")
    for dead in dead_offers[:10]:
        print(f"  - [404/410] {dead.get('entreprise')} — {dead.get('titre')} ({dead.get('url')})")
    if len(dead_offers) > 10:
        print(f"  - ... et {len(dead_offers) - 10} autre(s) lien(s) mort(s) supprimé(s).")

    return alive_offers


def main() -> int:
    if "--adzuna-only" in sys.argv:
        print("[CapStage] Mode test --adzuna-only (sans modification de offres.json)")
        adzuna_with_ts, _ = fetch_adzuna_all()
        print(f"\n[Adzuna] Total final retenu : {len(adzuna_with_ts)} offre(s)")
        for offer, _ in adzuna_with_ts[:5]:
            print(
                f"  - [{offer['pays']}] {offer['titre']} @ {offer['entreprise']} "
                f"({offer['domaine']} | {offer['datePublication']})"
            )
        return 0

    existing_offers = load_json_list(OUTPUT_OFFERS_PATH)
    cached_adzuna_offers: list[dict[str, Any]] = []
    cached_emploitic_offers: list[dict[str, Any]] = []
    for old_offer in existing_offers:
        if not isinstance(old_offer, dict):
            continue
        old_title = str(old_offer.get("titre") or "")
        old_company = str(old_offer.get("entreprise") or "").strip()
        if is_adzuna_offer(old_offer) and is_internship_title(old_title):
            if old_company.lower() in FAKE_TEST_COMPANIES:
                continue
            copied = dict(old_offer)
            copied["source"] = "adzuna"

            # Re-nettoie la localisation en cache (corrige villes homonymes, faux noms pays & villes dans le titre)
            old_city = str(copied.get("ville") or "").strip()
            old_country = str(copied.get("pays") or "").strip()
            adz_cc_match = re.match(r"^adz-([a-z]{2})-", str(copied.get("id") or ""), re.I)
            adz_cc = adz_cc_match.group(1).lower() if adz_cc_match else ""
            re_loc = None
            if not old_city or old_city.lower() in GENERIC_COUNTRY_CITY_NAMES or old_city.lower() == old_country.lower():
                re_loc = _extract_known_city_from_title(old_title)
            if not re_loc and old_city:
                re_loc = _parse_single_chunk(old_city, iso_country=adz_cc)
            if not re_loc and old_country:
                re_loc = parse_foreign_location(f"{old_city}, {old_country}".strip(", "), iso_country=adz_cc)
            if re_loc:
                new_city, new_country, new_flag, new_region = re_loc
                copied["ville"] = new_city
                copied["pays"] = new_country
                copied["drapeau"] = new_flag
                copied["region"] = new_region
                if new_country != old_country:
                    copied["conventionFr"] = new_country in CONVENTION_FRIENDLY_COUNTRIES
            elif old_city.lower() in GENERIC_COUNTRY_CITY_NAMES and old_country:
                copied["ville"] = old_country

            copied["domaine"] = classify_domain(
                old_title,
                "",
                "",
                old_company,
            )
            cached_adzuna_offers.append(copied)
        elif is_emploitic_offer(old_offer) and (
            is_internship_title(old_title) or EMPLOITIC_STAGE_TITLE_RE.search(old_title)
        ):
            copied = dict(old_offer)
            copied["source"] = "emploitic"
            copied["domaine"] = classify_domain(
                old_title,
                "",
                "",
                str(copied.get("entreprise") or ""),
            )
            if copied["domaine"] == "Tech":
                copied["domaine"] = "Informatique"
            cached_emploitic_offers.append(copied)

    companies = load_json_list(COMPANIES_PATH)
    manual_offers = load_json_list(MANUAL_OFFERS_PATH)

    print(
        f"[CapStage] {len(companies)} entreprises configurées | {len(manual_offers)} offre(s) manuelle(s) "
        f"| {len(cached_adzuna_offers)} offre(s) Adzuna en cache "
        f"| {len(cached_emploitic_offers)} offre(s) Emploitic DZ en cache"
    )

    scraped_with_ts: list[tuple[dict[str, Any], float]] = []
    success_boards = 0
    greenhouse_urls_fixed = 0

    for company in companies:
        name = company.get("name", "Unknown")
        ats = (company.get("ats") or "").lower().strip()
        slug = (company.get("slug") or "").strip()

        if not slug or ats not in {"greenhouse", "lever", "ashby", "smartrecruiters", "workable", "recruitee"}:
            print(f"  [SKIP] Entrée invalide : {company}")
            continue

        try:
            if ats == "greenhouse":
                found, gh_fixed = fetch_greenhouse(company)
                greenhouse_urls_fixed += gh_fixed
                capped = cap_company_offers(found, MAX_OFFERS_PER_COMPANY)
            elif ats == "lever":
                found = fetch_lever(company)
                capped = cap_company_offers(found, MAX_OFFERS_PER_COMPANY)
            elif ats == "ashby":
                found = fetch_ashby(company)
                capped = cap_company_offers(found, MAX_OFFERS_PER_COMPANY)
            elif ats == "workable":
                found = fetch_workable(company)
                capped = cap_company_offers(found, MAX_OFFERS_PER_COMPANY)
            elif ats == "recruitee":
                found = fetch_recruitee(company)
                capped = cap_company_offers(found, MAX_OFFERS_PER_COMPANY)
            else:
                capped = fetch_smartrecruiters(company)
                found = capped

            scraped_with_ts.extend(capped)
            success_boards += 1
            if ats in {"workable", "recruitee"}:
                print(f"  [{ats.capitalize()}] {name} -> {len(capped)} offres")
            else:
                print(f"  [OK] {name:<18} ({ats:<15}) -> {len(found)} stage(s) hors FR ({len(capped)} retenu(s))")
        except requests.HTTPError as exc:
            status = exc.response.status_code if exc.response is not None else "?"
            if ats in {"workable", "recruitee"}:
                print(f"  [{ats.capitalize()}] {name} -> HTTP {status}")
            else:
                print(f"  [WARN] {name:<18} ({ats}:{slug}) indisponible (HTTP {status})")
        except requests.RequestException as exc:
            if ats in {"workable", "recruitee"}:
                print(f"  [{ats.capitalize()}] {name} -> erreur réseau : {exc}")
            else:
                print(f"  [WARN] {name:<18} ({ats}:{slug}) erreur réseau : {exc}")
        except Exception as exc:  # noqa: BLE001
            if ats in {"workable", "recruitee"}:
                print(f"  [{ats.capitalize()}] {name} -> erreur inattendue : {exc}")
            else:
                print(f"  [WARN] {name:<18} ({ats}:{slug}) erreur inattendue : {exc}")

    # Collecte dédiée Algérie (Emploitic) avec repli cache en cas d'indisponibilité temporaire
    emploitic_with_ts, emploitic_had_error = fetch_emploitic_algeria()
    use_cached_emploitic = False
    if (emploitic_had_error or len(emploitic_with_ts) == 0) and cached_emploitic_offers:
        use_cached_emploitic = True
        print(
            f"[Emploitic DZ] Erreur ou 0 offre reçue — réinjection de "
            f"{len(cached_emploitic_offers)} ancienne(s) offre(s) Emploitic conservée(s)."
        )

    # Collecte complémentaire Adzuna (lundi/jeudi ou FORCE_ADZUNA=1), sinon conservation du cache
    refresh_adzuna, adzuna_reason = should_refresh_adzuna()
    adzuna_with_ts: list[tuple[dict[str, Any], float]] = []
    use_cached_adzuna = False

    if refresh_adzuna:
        print(f"\n[Adzuna] Rafraîchissement activé ({adzuna_reason}).")
        adzuna_with_ts, adzuna_had_error = fetch_adzuna_all()
        if adzuna_had_error or len(adzuna_with_ts) == 0:
            use_cached_adzuna = True
            if cached_adzuna_offers:
                print(
                    f"[Adzuna] Erreur API ou 0 offre reçue — réinjection de "
                    f"{len(cached_adzuna_offers)} ancienne(s) offre(s) Adzuna conservée(s)."
                )
    else:
        use_cached_adzuna = True
        print(
            f"\n[Adzuna] Pas d'appel API ({adzuna_reason}) — "
            f"conservation de {len(cached_adzuna_offers)} offre(s) Adzuna existante(s)."
        )

    # Tri des offres ATS, Emploitic et Adzuna séparément puis déduplication avec priorité :
    # Manuelles > ATS directs > Emploitic DZ > Adzuna, puis tri chronologique global des offres automatiques.
    scraped_with_ts.sort(key=lambda item: item[1], reverse=True)
    emploitic_with_ts.sort(key=lambda item: item[1], reverse=True)
    adzuna_with_ts.sort(key=lambda item: item[1], reverse=True)

    merged_manual: list[dict[str, Any]] = []
    merged_auto_with_ts: list[tuple[dict[str, Any], float]] = []
    merged_cached_emploitic: list[dict[str, Any]] = []
    merged_cached_adzuna: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    seen_urls: set[str] = set()
    seen_signatures: set[tuple[str, str, str]] = set()
    ats_kept_count = 0
    emploitic_kept_count = 0
    adzuna_kept_count = 0

    def register_offer(offer: dict[str, Any]) -> bool:
        offer_id = str(offer.get("id") or "").strip()
        offer_url = str(offer.get("url") or "").strip().rstrip("/").lower()
        if not offer_id or not offer_url:
            return False
        if offer_id in seen_ids or offer_url in seen_urls:
            return False

        sig = normalize_offer_signature(offer)
        if sig in seen_signatures:
            return False

        if offer.get("domaine") == "Supply Chain":
            offer["domaine"] = "Transport & Logistique"
        elif offer.get("domaine") == "Tech":
            offer["domaine"] = "Informatique"

        if not offer.get("region"):
            offer["region"] = get_region_for_country(str(offer.get("pays") or ""))

        seen_ids.add(offer_id)
        seen_urls.add(offer_url)
        seen_signatures.add(sig)
        return True

    for offer in manual_offers:
        if register_offer(offer):
            merged_manual.append(offer)

    for offer, sort_ts in scraped_with_ts:
        if register_offer(offer):
            merged_auto_with_ts.append((offer, sort_ts))
            ats_kept_count += 1

    for offer, sort_ts in emploitic_with_ts:
        if register_offer(offer):
            merged_auto_with_ts.append((offer, sort_ts))
            emploitic_kept_count += 1

    for offer, sort_ts in adzuna_with_ts:
        if register_offer(offer):
            merged_auto_with_ts.append((offer, sort_ts))
            adzuna_kept_count += 1

    merged_auto_with_ts.sort(key=lambda item: item[1], reverse=True)

    if use_cached_emploitic:
        for cached_offer in cached_emploitic_offers:
            if register_offer(cached_offer):
                merged_cached_emploitic.append(cached_offer)
                emploitic_kept_count += 1

    if use_cached_adzuna:
        for cached_offer in cached_adzuna_offers:
            if register_offer(cached_offer):
                merged_cached_adzuna.append(cached_offer)
                adzuna_kept_count += 1

    merged_offers = [
        *merged_manual,
        *(offer for offer, _ in merged_auto_with_ts),
        *merged_cached_emploitic,
        *merged_cached_adzuna,
    ]

    merged_offers = filter_alive_offers(merged_offers)

    domain_counts = Counter(offer.get("domaine", "Autre") for offer in merged_offers)
    region_counts = Counter(offer.get("region", "Europe") for offer in merged_offers)

    print("\n" + "=" * 72)
    print("RÉSUMÉ DE LA COLLECTE CAPSTAGE")
    print("=" * 72)
    print(f"  • Entreprises ATS scannées         : {success_boards}/{len(companies)}")
    print(f"  • Offres ATS retenues              : {ats_kept_count}")
    print(f"  • Liens Greenhouse normalisés      : {greenhouse_urls_fixed}")
    print(f"  • Offres Emploitic DZ retenues     : {emploitic_kept_count}")
    print(f"  • Offres Adzuna retenues           : {adzuna_kept_count}")
    print(f"  • Offres manuelles fusionnées      : {len(merged_manual)}")
    print(f"  • Total final après déduplication  : {len(merged_offers)}")
    print("-" * 72)
    print("  RÉPARTITION PAR RÉGION :")
    for reg_name in [
        "Asie",
        "Afrique",
        "Moyen-Orient",
        "Europe",
        "Amérique du Nord",
        "Amérique Latine",
        "Océanie",
    ]:
        if reg_name in {"Asie", "Afrique", "Europe", "Amérique du Nord"} or region_counts.get(reg_name, 0) > 0:
            print(f"    - {reg_name:<24} : {region_counts.get(reg_name, 0)}")
    print("-" * 72)
    print("  RÉPARTITION PAR DOMAINE :")
    for dom_name in [
        "Informatique",
        "Mode & Luxe",
        "Transport & Logistique",
        "Jeux Vidéo",
        "Design",
        "Finance",
        "Marketing",
        "Business Development",
        "Autre",
    ]:
        print(f"    - {dom_name:<24} : {domain_counts.get(dom_name, 0)}")
    print("=" * 72)

    if companies and success_boards == 0:
        print(
            "[GARDE-FOU] Aucun board ATS accessible (réseau indisponible) : "
            "offres.json existant conservé sans modification."
        )
        return 1

    if len(merged_offers) < MIN_TOTAL_OFFERS_SAFEGUARD:
        print(
            f"[GARDE-FOU] Total récupéré ({len(merged_offers)}) inférieur au seuil minimal "
            f"de {MIN_TOTAL_OFFERS_SAFEGUARD} offres : offres.json existant conservé sans modification."
        )
        return 0

    OUTPUT_OFFERS_PATH.write_text(
        json.dumps(merged_offers, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"[SUCCÈS] {OUTPUT_OFFERS_PATH.name} mis à jour avec {len(merged_offers)} offres.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
