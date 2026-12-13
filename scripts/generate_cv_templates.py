#!/usr/bin/env python3
"""
CapStage.OS — Générateur reproductible des 5 modèles de CV internationaux (.docx).

Génère dans `templates/` :
  1. CapStage_CV_US_Canada_ATS.docx   (US Letter, 1 colonne, 0 tableau, taquets de tabulation droite)
  2. CapStage_CV_UK_Australia.docx    (A4, accent bleu marine #1B365D, 1 colonne ATS-friendly)
  3. CapStage_CV_Japon_Rirekisho.docx (A4, grille JIS post-2021 sans case genre, cadre photo 30x40 mm)
  4. CapStage_CV_Coree_Iryeokseo.docx (A4, format Iryeokseo avec photo 3.5x4.5 cm + sections bilingues)
  5. CapStage_CV_DACH_Lebenslauf.docx (A4, accent ardoise #1F2937, dates MM/AAAA, photo optionnelle)

Utilisation :
    python scripts/generate_cv_templates.py
    (ou via uv : uv run --with python-docx python scripts/generate_cv_templates.py)
"""

from __future__ import annotations

from pathlib import Path

from docx import Document
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Cm, Inches, Mm, Pt, RGBColor

ROOT_DIR = Path(__file__).resolve().parent.parent
TEMPLATES_DIR = ROOT_DIR / "templates"

COLOR_INK = RGBColor(0x11, 0x11, 0x11)
COLOR_MUTED = RGBColor(0x55, 0x5B, 0x66)
COLOR_HINT = RGBColor(0x6B, 0x72, 0x80)
COLOR_NAVY = RGBColor(0x1B, 0x36, 0x5D)
COLOR_SLATE = RGBColor(0x1F, 0x29, 0x37)
COLOR_TEAL = RGBColor(0x0F, 0x4C, 0x5C)


# =============================================================================
# UTILITAIRES XML OPENXML (Compatibles Word, LibreOffice & Google Docs)
# =============================================================================

def set_font_east_asia(run, font_name: str) -> None:
    """Définit la police sur ascii, hAnsi et eastAsia pour un rendu propre CJK/Latin."""
    run.font.name = font_name
    rpr = run._r.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.insert(0, rfonts)
    rfonts.set(qn("w:ascii"), font_name)
    rfonts.set(qn("w:hAnsi"), font_name)
    rfonts.set(qn("w:eastAsia"), font_name)
    rfonts.set(qn("w:cs"), font_name)


def set_paragraph_bottom_border(paragraph, color_hex: str = "111111", size: str = "8") -> None:
    """Ajoute un filet horizontal propre sous un paragraphe (titre de section)."""
    ppr = paragraph._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), size)
    bottom.set(qn("w:space"), "2")
    bottom.set(qn("w:color"), color_hex)
    pbdr.append(bottom)
    ppr.append(pbdr)


def set_cell_shading(cell, fill_hex: str) -> None:
    tcpr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcpr.append(shd)


def set_cell_margins(cell, top: int = 60, bottom: int = 60, left: int = 90, right: int = 90) -> None:
    """Définit le padding interne d'une cellule en twips (1 pt = 20 twips)."""
    tcpr = cell._tc.get_or_add_tcPr()
    tcmar = OxmlElement("w:tcMar")
    for side, val in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcmar.append(node)
    tcpr.append(tcmar)


def set_cell_borders(
    cell,
    *,
    top: tuple[str, str, str] | None = None,
    bottom: tuple[str, str, str] | None = None,
    left: tuple[str, str, str] | None = None,
    right: tuple[str, str, str] | None = None,
) -> None:
    """Définit individuellement les bordures d'une cellule : (val, sz, color)."""
    tcpr = cell._tc.get_or_add_tcPr()
    tcborders = tcpr.find(qn("w:tcBorders"))
    if tcborders is None:
        tcborders = OxmlElement("w:tcBorders")
        tcpr.append(tcborders)
    for side, spec in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        if spec is None:
            continue
        val, sz, color = spec
        el = tcborders.find(qn(f"w:{side}"))
        if el is None:
            el = OxmlElement(f"w:{side}")
            tcborders.append(el)
        el.set(qn("w:val"), val)
        if val != "none":
            el.set(qn("w:sz"), sz)
            el.set(qn("w:space"), "0")
            el.set(qn("w:color"), color)


def set_table_borders(table, color: str = "222222", sz: str = "6", inside_color: str | None = None) -> None:
    """Applique une grille propre sur un tableau (extérieur + intérieur)."""
    tblpr = table._tbl.tblPr
    ic = inside_color or color
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="{ic}"/>'
        f'<w:insideV w:val="single" w:sz="4" w:space="0" w:color="{ic}"/>'
        f"</w:tblBorders>"
    )
    tblpr.append(borders)


def remove_table_borders(table) -> None:
    """Supprime toutes les bordures d'un tableau (ex. mise en page DACH)."""
    tblpr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        '<w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/>'
        '<w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/>'
        "</w:tblBorders>"
    )
    tblpr.append(borders)


def set_row_height(row, height_mm: float, rule: str = "atLeast") -> None:
    trpr = row._tr.get_or_add_trPr()
    trh = OxmlElement("w:trHeight")
    trh.set(qn("w:val"), str(int(Mm(height_mm).twips)))
    trh.set(qn("w:hRule"), rule)
    trpr.append(trh)


def set_col_widths(table, widths) -> None:
    table.autofit = False
    for row in table.rows:
        for idx, w in enumerate(widths):
            if idx < len(row.cells):
                row.cells[idx].width = w


def add_run(
    p,
    text: str,
    *,
    font: str = "Calibri",
    size: float = 10,
    bold: bool = False,
    italic: bool = False,
    color: RGBColor = COLOR_INK,
):
    run = p.add_run(text)
    set_font_east_asia(run, font)
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = color
    return run


def add_ats_section_heading(doc: Document, title: str, *, font: str = "Calibri", size: float = 10.5, color: RGBColor = COLOR_INK, border_hex: str = "111111") -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    set_paragraph_bottom_border(p, color_hex=border_hex, size="6")
    add_run(p, title, font=font, size=size, bold=True, color=color)


def add_ats_split_line(
    doc: Document,
    left_text: str,
    right_text: str,
    right_tab_pos,
    *,
    font: str = "Calibri",
    size: float = 10,
    left_bold: bool = True,
    left_italic: bool = False,
    right_italic: bool = False,
    space_before: float = 4,
    space_after: float = 1,
    left_color: RGBColor = COLOR_INK,
    right_color: RGBColor = COLOR_MUTED,
) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.tab_stops.add_tab_stop(right_tab_pos, WD_TAB_ALIGNMENT.RIGHT)
    add_run(p, left_text, font=font, size=size, bold=left_bold, italic=left_italic, color=left_color)
    add_run(p, "\t" + right_text, font=font, size=size, italic=right_italic, color=right_color)


def add_ats_bullet(doc: Document, text: str, *, font: str = "Calibri", size: float = 9.5, color: RGBColor = COLOR_INK) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Inches(0.2)
    p.paragraph_format.first_line_indent = Inches(-0.14)
    p.paragraph_format.space_before = Pt(0.5)
    p.paragraph_format.space_after = Pt(1.5)
    p.paragraph_format.line_spacing = 1.12
    add_run(p, "•  ", font=font, size=size, bold=True, color=color)
    add_run(p, text, font=font, size=size, color=color)


# =============================================================================
# 1. ÉTATS-UNIS & CANADA — STANDARD ATS / HARVARD (100 % SANS TABLEAU)
# =============================================================================

def build_us_canada(out_path: Path) -> None:
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Inches(8.5)
    sec.page_height = Inches(11.0)
    sec.top_margin = Inches(0.55)
    sec.bottom_margin = Inches(0.55)
    sec.left_margin = Inches(0.55)
    sec.right_margin = Inches(0.55)
    right_tab = Inches(8.5 - 1.10)  # 7.40 in

    # En-tête centré (nom + coordonnées)
    p_name = doc.add_paragraph()
    p_name.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_name.paragraph_format.space_before = Pt(0)
    p_name.paragraph_format.space_after = Pt(2)
    add_run(p_name, "FIRSTNAME LASTNAME", font="Calibri", size=16, bold=True, color=COLOR_INK)

    p_contact = doc.add_paragraph()
    p_contact.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_contact.paragraph_format.space_before = Pt(0)
    p_contact.paragraph_format.space_after = Pt(4)
    add_run(
        p_contact,
        "[City, Country — Eligible for J-1 / Co-op Visa]  |  +33 6 XX XX XX XX  |  email@university.edu  |  linkedin.com/in/yourprofile  |  github.com/portfolio",
        font="Calibri",
        size=9.5,
        color=COLOR_MUTED,
    )

    # EDUCATION
    add_ats_section_heading(doc, "EDUCATION", font="Calibri", size=10.5)
    add_ats_split_line(
        doc,
        "[Name of Your Grande École / University]",
        "City, France",
        right_tab,
        size=10,
        left_bold=True,
        space_before=3,
    )
    add_ats_split_line(
        doc,
        "Master in Management / M.Sc. in [Field] (Equivalent to US Master's Degree)",
        "Expected Graduation: June 2027",
        right_tab,
        size=9.5,
        left_bold=False,
        left_italic=True,
        right_italic=True,
        space_before=0,
        space_after=2,
    )
    add_ats_bullet(
        doc,
        "Relevant Coursework: Corporate Finance, Supply Chain Analytics, International Strategy, Python & SQL for Data.",
    )
    add_ats_bullet(
        doc,
        "Academic Standing: [Top 10% of Cohort / GPA 3.7/4.0] — Exchange Semester at [Partner University, Country].",
    )

    add_ats_split_line(
        doc,
        "[Previous University / Classe Préparatoire (CPGE)]",
        "City, France",
        right_tab,
        size=10,
        left_bold=True,
        space_before=4,
    )
    add_ats_split_line(
        doc,
        "Bachelor of Science (B.S.) in [Field]  [or: 2-Year Intensive Undergraduate Preparatory Program]",
        "Sept 2022 – June 2025",
        right_tab,
        size=9.5,
        left_bold=False,
        left_italic=True,
        right_italic=True,
        space_before=0,
        space_after=2,
    )

    # EXPERIENCE
    add_ats_section_heading(doc, "EXPERIENCE", font="Calibri", size=10.5)
    add_ats_split_line(doc, "[Company Name]", "City, Country", right_tab, size=10, left_bold=True, space_before=3)
    add_ats_split_line(
        doc,
        "[Role Title] Intern (Business Development / Supply Chain / Software / Finance)",
        "May 2026 – Aug 2026",
        right_tab,
        size=9.5,
        left_bold=False,
        left_italic=True,
        right_italic=True,
        space_before=0,
        space_after=2,
    )
    add_ats_bullet(
        doc,
        "Analyzed [dataset / pricing / operations] across [X] accounts, identifying [$XXK] in cost savings and improving efficiency by [+X%].",
    )
    add_ats_bullet(
        doc,
        "Built and automated [dashboard / workflow / script] using [SQL / Python / Excel VBA], cutting weekly reporting time by [-X%].",
    )
    add_ats_bullet(
        doc,
        "Partnered with cross-functional teams (Sales, Ops, Product) across [X] markets to launch [initiative] [X] weeks ahead of schedule.",
    )

    add_ats_split_line(doc, "[Previous Company Name]", "City, Country", right_tab, size=10, left_bold=True, space_before=5)
    add_ats_split_line(
        doc,
        "[Role Title] Intern",
        "June 2025 – Aug 2025",
        right_tab,
        size=9.5,
        left_bold=False,
        left_italic=True,
        right_italic=True,
        space_before=0,
        space_after=2,
    )
    add_ats_bullet(
        doc,
        "Executed [outbound campaign / market study / product feature] targeting [X] prospects, generating [+X%] qualified pipeline.",
    )
    add_ats_bullet(
        doc,
        "Streamlined [client onboarding / inventory tracking] process for [X] stakeholders, raising satisfaction score to [X/5].",
    )

    # PROJECTS & LEADERSHIP
    add_ats_section_heading(doc, "PROJECTS & LEADERSHIP", font="Calibri", size=10.5)
    add_ats_split_line(
        doc,
        "[Student Association / Technical Project Name] — [Your Role]",
        "Sept 2025 – Present",
        right_tab,
        size=10,
        left_bold=True,
        space_before=3,
    )
    add_ats_bullet(
        doc,
        "Led a team of [X] students managing a [€XX,XXX] budget; negotiated [X] corporate sponsorships (+[X%] YoY funding).",
    )
    add_ats_bullet(
        doc,
        "Designed and shipped [web app / forecasting model / case study] using [Python / Figma / Power BI], serving [XXX+] users.",
    )

    # SKILLS & LANGUAGES
    add_ats_section_heading(doc, "SKILLS & LANGUAGES", font="Calibri", size=10.5)
    for label, content in (
        ("Technical & Tools: ", "Excel (VBA, Pivot Tables), SQL, Python, Power BI, Tableau, Salesforce, Notion, Figma."),
        ("Languages: ", "French (Native), English (Fluent — C1 / TOEFL [XXX]), Spanish (Intermediate — B2)."),
        ("Interests: ", "[2–3 specific, memorable interests — e.g. Trail Running, Specialty Coffee, Geopolitics]."),
    ):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(1.5)
        p.paragraph_format.space_after = Pt(1.5)
        p.paragraph_format.line_spacing = 1.12
        add_run(p, label, font="Calibri", size=9.5, bold=True, color=COLOR_INK)
        add_run(p, content, font="Calibri", size=9.5, color=COLOR_INK)

    doc.save(out_path)


# =============================================================================
# 2. ROYAUME-UNI & AUSTRALIE — COMMONWEALTH (A4, BLEU MARINE, ATS-FRIENDLY)
# =============================================================================

def build_uk_australia(out_path: Path) -> None:
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Inches(0.65)
    sec.bottom_margin = Inches(0.65)
    sec.left_margin = Inches(0.65)
    sec.right_margin = Inches(0.65)
    right_tab = Mm(210) - Inches(1.30)

    # En-tête sobre bleu marine
    p_name = doc.add_paragraph()
    p_name.paragraph_format.space_before = Pt(0)
    p_name.paragraph_format.space_after = Pt(2)
    add_run(p_name, "FIRSTNAME LASTNAME", font="Calibri", size=17, bold=True, color=COLOR_NAVY)

    p_contact = doc.add_paragraph()
    p_contact.paragraph_format.space_before = Pt(0)
    p_contact.paragraph_format.space_after = Pt(1.5)
    add_run(
        p_contact,
        "[London, UK / Sydney, Australia]  |  +33 6 XX XX XX XX  |  firstname.lastname@email.com  |  linkedin.com/in/yourprofile",
        font="Calibri",
        size=9.5,
        color=COLOR_MUTED,
    )

    p_visa = doc.add_paragraph()
    p_visa.paragraph_format.space_before = Pt(0)
    p_visa.paragraph_format.space_after = Pt(4)
    add_run(
        p_visa,
        "[Visa / Right to Work status: e.g. Eligible for Australia Working Holiday Visa (Subclass 417) / UK Government Authorised Exchange]",
        font="Calibri",
        size=9.5,
        italic=True,
        color=COLOR_NAVY,
    )

    # PERSONAL PROFILE
    add_ats_section_heading(doc, "PERSONAL PROFILE", font="Calibri", size=10.5, color=COLOR_NAVY, border_hex="1B365D")
    p_prof = doc.add_paragraph()
    p_prof.paragraph_format.space_before = Pt(2)
    p_prof.paragraph_format.space_after = Pt(4)
    p_prof.paragraph_format.line_spacing = 1.15
    add_run(
        p_prof,
        "Final-year Master in Management student specialising in [Supply Chain / Finance / Marketing / Data], seeking a [4–6 month] internship from [Month Year]. Experienced in analysing international KPIs and organising cross-functional projects, with a proven track record of delivering measurable improvements in fast-paced teams.",
        font="Calibri",
        size=10,
        color=COLOR_INK,
    )

    # EDUCATION
    add_ats_section_heading(doc, "EDUCATION", font="Calibri", size=10.5, color=COLOR_NAVY, border_hex="1B365D")
    add_ats_split_line(
        doc,
        "[Name of University / Business School] — City, France",
        "Sept 2025 – June 2027",
        right_tab,
        size=10.5,
        left_bold=True,
        space_before=3,
    )
    add_ats_split_line(
        doc,
        "Master of Science (MSc) / Master in Management (Predicted: Upper Second-Class 2:1 / First-Class equiv.)",
        "Top 15% of cohort",
        right_tab,
        size=10,
        left_bold=False,
        left_italic=True,
        right_italic=True,
        space_before=0,
        space_after=2,
    )
    add_ats_bullet(
        doc,
        "Key Modules: International Strategy, Corporate Finance, Operations Modelling, Business Analytics.",
        size=10,
    )

    add_ats_split_line(
        doc,
        "[Previous University] — City, France",
        "Sept 2022 – June 2025",
        right_tab,
        size=10.5,
        left_bold=True,
        space_before=4,
    )
    add_ats_split_line(
        doc,
        "Bachelor's Degree (BA / BSc Hons equivalent) in [Subject]",
        "Graduated with Honours",
        right_tab,
        size=10,
        left_bold=False,
        left_italic=True,
        right_italic=True,
        space_before=0,
        space_after=2,
    )

    # RELEVANT EXPERIENCE
    add_ats_section_heading(doc, "RELEVANT EXPERIENCE", font="Calibri", size=10.5, color=COLOR_NAVY, border_hex="1B365D")
    add_ats_split_line(
        doc,
        "[Role Title] Intern — [Company Name], City, Country",
        "May 2026 – Aug 2026",
        right_tab,
        size=10.5,
        left_bold=True,
        space_before=3,
    )
    add_ats_bullet(
        doc,
        "Analysed weekly commercial performance across [X] regional accounts, contributing to a [+14%] lift in forecast accuracy.",
        size=10,
    )
    add_ats_bullet(
        doc,
        "Organised client onboarding documentation and automated Excel/Power BI dashboards, saving [5] hours per week.",
        size=10,
    )
    add_ats_bullet(
        doc,
        "Coordinated with stakeholders across Europe and APAC to deliver [programme / launch] on budget.",
        size=10,
    )

    add_ats_split_line(
        doc,
        "[Junior Role / Vacationer / Part-Time Role] — [Organisation], City",
        "Sept 2025 – Apr 2026",
        right_tab,
        size=10.5,
        left_bold=True,
        space_before=5,
    )
    add_ats_bullet(
        doc,
        "Managed [X] client queries per week and optimised reporting workflows, reducing response time by [-25%].",
        size=10,
    )

    # SKILLS & LANGUAGES
    add_ats_section_heading(doc, "SKILLS & LANGUAGES", font="Calibri", size=10.5, color=COLOR_NAVY, border_hex="1B365D")
    for label, content in (
        ("Technical & Software: ", "Microsoft Excel (Pivot Tables, VBA), Power BI, SQL, Python, Salesforce, Google Analytics."),
        ("Languages: ", "French (Native), English (Fluent — C1 / IELTS [7.5]), [Third Language] (Intermediate — B2)."),
    ):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(1.5)
        p.paragraph_format.space_after = Pt(1.5)
        add_run(p, label, font="Calibri", size=10, bold=True)
        add_run(p, content, font="Calibri", size=10)

    # EXTRACURRICULAR & INTERESTS
    add_ats_section_heading(doc, "EXTRACURRICULAR & INTERESTS", font="Calibri", size=10.5, color=COLOR_NAVY, border_hex="1B365D")
    add_ats_bullet(
        doc,
        "[President / Treasurer], [Student Society] — Organised [event] for [300+] attendees and managed a [£12,000] budget.",
        size=10,
    )
    add_ats_bullet(
        doc,
        "Interests: [Long-distance running, international current affairs, photography].",
        size=10,
    )

    # REFERENCES
    add_ats_section_heading(doc, "REFERENCES", font="Calibri", size=10.5, color=COLOR_NAVY, border_hex="1B365D")
    p_ref = doc.add_paragraph()
    p_ref.paragraph_format.space_before = Pt(2)
    p_ref.paragraph_format.space_after = Pt(0)
    add_run(p_ref, "Available upon request.", font="Calibri", size=10, italic=True, color=COLOR_MUTED)

    doc.save(out_path)


# =============================================================================
# 3. JAPON — RIREKISHO (履歴書) STANDARD JIS POST-2021 (SANS CASE GENRE)
# =============================================================================

def build_japan_rirekisho(out_path: Path) -> None:
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Inches(0.5)
    sec.bottom_margin = Inches(0.5)
    sec.left_margin = Inches(0.5)
    sec.right_margin = Inches(0.5)
    jp_font = "Yu Gothic"

    # Titre + Date
    p_top = doc.add_paragraph()
    p_top.paragraph_format.space_before = Pt(0)
    p_top.paragraph_format.space_after = Pt(4)
    p_top.paragraph_format.tab_stops.add_tab_stop(Mm(210) - Inches(1.0), WD_TAB_ALIGNMENT.RIGHT)
    add_run(p_top, "履 歴 書   (Rirekisho — JIS Standard)", font=jp_font, size=14, bold=True)
    add_run(p_top, "\t[YYYY]年 [MM]月 [DD]日 現在", font=jp_font, size=9, color=COLOR_HINT)

    # Bloc identité (gauche) + Cadre photo 30x40 mm (droite)
    id_tbl = doc.add_table(rows=5, cols=3)
    id_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(id_tbl, color="222222", sz="6", inside_color="888888")
    widths_id = [Mm(32), Mm(116), Mm(36)]
    set_col_widths(id_tbl, widths_id)

    # Fusionner la colonne photo sur les 4 premières lignes (~40 mm de haut)
    photo_cell = id_tbl.cell(0, 2).merge(id_tbl.cell(3, 2))
    photo_cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    set_cell_shading(photo_cell, "F5F5F5")
    set_cell_margins(photo_cell, top=60, bottom=60, left=60, right=60)
    p_ph = photo_cell.paragraphs[0]
    p_ph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_run(p_ph, "写真\n30×40 mm\n", font=jp_font, size=8.5, bold=True, color=COLOR_MUTED)
    add_run(p_ph, "[Costume sombre,\nfond uni]", font=jp_font, size=7, color=COLOR_HINT)

    id_rows = [
        ("ふりがな", "[Ex. マルタン アレクサンドル / Katakana Furigana]", 8.0),
        ("氏 名 (Name)", "[Ex. MARTIN Alexandre]", 12.0),
        ("生年月日 (DOB)", "[Ex. 2003年 04月 12日 生 (満 23歳)]", 9.0),
        ("現住所 (Address)", "〒[XXX-XXXX]  [Ex. Tokyo / Paris, France — Visa: Working Holiday / Student]", 11.0),
    ]
    for r_idx, (lbl, val, h_mm) in enumerate(id_rows):
        set_row_height(id_tbl.rows[r_idx], h_mm)
        c0, c1 = id_tbl.cell(r_idx, 0), id_tbl.cell(r_idx, 1)
        set_cell_shading(c0, "F0F2F5")
        set_cell_margins(c0, top=40, bottom=40, left=70, right=70)
        set_cell_margins(c1, top=40, bottom=40, left=80, right=80)
        c0.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        c1.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        add_run(c0.paragraphs[0], lbl, font=jp_font, size=8.5, bold=True)
        add_run(c1.paragraphs[0], val, font=jp_font, size=9 if r_idx != 1 else 11, bold=(r_idx == 1), color=COLOR_HINT)

    # Ligne contact (téléphone + email sur toute la largeur)
    set_row_height(id_tbl.rows[4], 9.0)
    c_lbl = id_tbl.cell(4, 0)
    c_val = id_tbl.cell(4, 1).merge(id_tbl.cell(4, 2))
    set_cell_shading(c_lbl, "F0F2F5")
    set_cell_margins(c_lbl, top=40, bottom=40, left=70, right=70)
    set_cell_margins(c_val, top=40, bottom=40, left=80, right=80)
    add_run(c_lbl.paragraphs[0], "連絡先 (Contact)", font=jp_font, size=8.5, bold=True)
    add_run(
        c_val.paragraphs[0],
        "TEL: [+33 6 XX XX XX XX / +81 ...]   |   Email: [email@university.edu]   |   LinkedIn / GitHub",
        font=jp_font,
        size=8.5,
        color=COLOR_HINT,
    )

    # Petit espace
    p_sp = doc.add_paragraph()
    p_sp.paragraph_format.space_before = Pt(3)
    p_sp.paragraph_format.space_after = Pt(2)

    # Tableau chronologique 学歴・職歴
    hist_entries = [
        ("年 (Year)", "月 (Mo)", "学 歴 ・ 職 歴  (Education & Experience — Du plus ancien au plus récent)", True, False),
        ("", "", "学 歴  (Education)", False, True),
        ("2022", "09", "[Ex. Université Paris / École] 学士課程 入学 (Enrolled in Bachelor's Program)", False, False),
        ("2025", "06", "[Ex. Université Paris / École] 学士課程 卒業 (Graduated)", False, False),
        ("2025", "09", "[Ex. Grande École] 修士課程 [Domaine] 入学 (Enrolled in Master's Program)", False, False),
        ("2027", "06", "[Ex. Grande École] 修士課程 卒業見込み (Expected Graduation)", False, False),
        ("", "", "職 歴  (Work & Internships)", False, True),
        ("2026", "05", "[Ex. Entreprise ABC] インターンシップ 参加 ([Role] Intern — Mission courte)", False, False),
        ("2026", "08", "[Ex. Entreprise ABC] インターンシップ 満了 (Completed)", False, False),
        ("", "", "以上", False, False),
    ]
    h_tbl = doc.add_table(rows=len(hist_entries), cols=3)
    h_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(h_tbl, color="222222", sz="6", inside_color="999999")
    set_col_widths(h_tbl, [Mm(20), Mm(14), Mm(150)])

    for idx, (yr, mo, desc, is_hdr, is_center) in enumerate(hist_entries):
        set_row_height(h_tbl.rows[idx], 6.5 if not is_hdr else 7.0)
        for c_i, txt in enumerate((yr, mo, desc)):
            cell = h_tbl.cell(idx, c_i)
            set_cell_margins(cell, top=30, bottom=30, left=60, right=60)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            if is_hdr:
                set_cell_shading(cell, "E8ECEF")
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_run(p, txt, font=jp_font, size=8.5, bold=True)
            else:
                if c_i in (0, 1) or is_center:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                elif desc == "以上":
                    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
                is_placeholder = txt.startswith("[Ex.")
                add_run(
                    p,
                    txt,
                    font=jp_font,
                    size=8.5,
                    bold=(is_center or desc == "以上"),
                    color=COLOR_HINT if is_placeholder else COLOR_INK,
                )

    p_sp2 = doc.add_paragraph()
    p_sp2.paragraph_format.space_before = Pt(3)
    p_sp2.paragraph_format.space_after = Pt(2)

    # Tableau 免許・資格 (Certifications & Langues)
    cert_rows = [
        ("年", "月", "免 許 ・ 資 格  (Certifications & Language Scores)", True),
        ("2025", "12", "[Ex. 日本語能力試験 (JLPT) N3 / N2 合格]", False),
        ("2025", "06", "[Ex. TOEIC 920点 / IELTS 7.5 — Français langue maternelle]", False),
    ]
    c_tbl = doc.add_table(rows=len(cert_rows), cols=3)
    c_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(c_tbl, color="222222", sz="6", inside_color="999999")
    set_col_widths(c_tbl, [Mm(20), Mm(14), Mm(150)])
    for idx, (yr, mo, desc, is_hdr) in enumerate(cert_rows):
        set_row_height(c_tbl.rows[idx], 6.5)
        for c_i, txt in enumerate((yr, mo, desc)):
            cell = c_tbl.cell(idx, c_i)
            set_cell_margins(cell, top=30, bottom=30, left=60, right=60)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            if is_hdr:
                set_cell_shading(cell, "E8ECEF")
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_run(p, txt, font=jp_font, size=8.5, bold=True)
            else:
                if c_i in (0, 1):
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_run(p, txt, font=jp_font, size=8.5, color=COLOR_HINT if txt.startswith("[Ex.") else COLOR_INK)

    p_sp3 = doc.add_paragraph()
    p_sp3.paragraph_format.space_before = Pt(3)
    p_sp3.paragraph_format.space_after = Pt(2)

    # Encadrés 志望動機・自己PR et 本人希望記入欄
    box_tbl = doc.add_table(rows=4, cols=1)
    box_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(box_tbl, color="222222", sz="6", inside_color="999999")
    set_col_widths(box_tbl, [Mm(184)])

    box_specs = [
        ("志望動機・自己PR  (Motivation & Self-PR — Remplace la lettre de motivation)", True, 6.5),
        (
            "[Ex. Explique en 4 à 6 lignes pourquoi tu vises cette entreprise au Japon, 1 réalisation chiffrée issue d'un stage/projet, et comment tes compétences linguistiques/techniques contribueront à l'équipe.]",
            False,
            26.0,
        ),
        ("本人希望記入欄  (Personal Requests — Dates de stage, visa, disponibilité)", True, 6.5),
        (
            "[Ex. 貴社の規定に従います (Je me conforme aux règles de l'entreprise). Disponibilité stage : MM/2026 – MM/2026. Éligible au visa Working Holiday / Designated Activities.]",
            False,
            14.0,
        ),
    ]
    for idx, (txt, is_hdr, h_mm) in enumerate(box_specs):
        set_row_height(box_tbl.rows[idx], h_mm)
        cell = box_tbl.cell(idx, 0)
        set_cell_margins(cell, top=40, bottom=40, left=80, right=80)
        if is_hdr:
            set_cell_shading(cell, "E8ECEF")
            add_run(cell.paragraphs[0], txt, font=jp_font, size=8.5, bold=True)
        else:
            add_run(cell.paragraphs[0], txt, font=jp_font, size=8.5, color=COLOR_HINT)

    doc.save(out_path)


# =============================================================================
# 4. CORÉE DU SUD — IRYEOKSEO (이력서) SOBRE & BILINGUE
# =============================================================================

def build_korea_iryeokseo(out_path: Path) -> None:
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Inches(0.55)
    sec.bottom_margin = Inches(0.55)
    sec.left_margin = Inches(0.55)
    sec.right_margin = Inches(0.55)
    kr_font = "Malgun Gothic"

    # Titre centré
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_before = Pt(0)
    p_title.paragraph_format.space_after = Pt(6)
    add_run(p_title, "이  력  서   (RESUME / IRYEOKSEO)", font=kr_font, size=15, bold=True, color=COLOR_SLATE)

    # Bloc supérieur : photo 3.5x4.5 cm à gauche + infos personnelles à droite
    top_tbl = doc.add_table(rows=5, cols=3)
    top_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(top_tbl, color="1F2937", sz="6", inside_color="9CA3AF")
    set_col_widths(top_tbl, [Mm(38), Mm(38), Mm(106)])

    ph = top_tbl.cell(0, 0).merge(top_tbl.cell(4, 0))
    ph.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    set_cell_shading(ph, "F3F4F6")
    p_ph = ph.paragraphs[0]
    p_ph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_run(p_ph, "사진 (Photo)\n3.5 × 4.5 cm\n", font=kr_font, size=8.5, bold=True, color=COLOR_MUTED)
    add_run(p_ph, "[Tenue sobre]", font=kr_font, size=7.5, color=COLOR_HINT)

    info_rows = [
        ("성명 (Full Name)", "[Ex. MARTIN Alexandre  (Optional Hangul: 알렉상드르 마르탱)]"),
        ("생년월일 (DOB)", "[Ex. 2003.04.12  (Optional for international firms)]"),
        ("연락처 (Contact)", "[+33 6 XX XX XX XX / +82 10-XXXX-XXXX]  |  [email@university.edu]"),
        ("비자 상태 (Visa)", "[Ex. Eligible for H-1 Working Holiday / D-2 / D-10 / Internship Visa]"),
        ("포트폴리오 (Links)", "[linkedin.com/in/yourprofile  |  github.com/handle  |  Portfolio URL]"),
    ]
    for r_i, (k, v) in enumerate(info_rows):
        set_row_height(top_tbl.rows[r_i], 9.0)
        ck, cv = top_tbl.cell(r_i, 1), top_tbl.cell(r_i, 2)
        set_cell_shading(ck, "EEF2F6")
        set_cell_margins(ck, top=40, bottom=40, left=70, right=70)
        set_cell_margins(cv, top=40, bottom=40, left=80, right=80)
        ck.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        cv.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        add_run(ck.paragraphs[0], k, font=kr_font, size=8.5, bold=True)
        add_run(cv.paragraphs[0], v, font=kr_font, size=8.5, color=COLOR_HINT)

    def add_kr_section(title: str, headers: list[str], rows: list[list[str]], widths: list) -> None:
        p_h = doc.add_paragraph()
        p_h.paragraph_format.space_before = Pt(8)
        p_h.paragraph_format.space_after = Pt(3)
        p_h.paragraph_format.keep_with_next = True
        add_run(p_h, title, font=kr_font, size=10, bold=True, color=COLOR_SLATE)

        tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_table_borders(tbl, color="1F2937", sz="6", inside_color="9CA3AF")
        set_col_widths(tbl, widths)

        set_row_height(tbl.rows[0], 7.0)
        for ci, h_txt in enumerate(headers):
            cell = tbl.cell(0, ci)
            set_cell_shading(cell, "E5E7EB")
            set_cell_margins(cell, top=35, bottom=35, left=65, right=65)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            add_run(p, h_txt, font=kr_font, size=8.5, bold=True)

        for ri, row_vals in enumerate(rows, start=1):
            set_row_height(tbl.rows[ri], 8.0)
            for ci, val in enumerate(row_vals):
                cell = tbl.cell(ri, ci)
                set_cell_margins(cell, top=35, bottom=35, left=65, right=65)
                cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
                p = cell.paragraphs[0]
                if ci == 0:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_run(p, val, font=kr_font, size=8.5, color=COLOR_HINT if "[" in val else COLOR_INK)

    add_kr_section(
        "■ 학력사항  (Education)",
        ["기간 (Period)", "학교명 (Institution)", "전공 및 학위 (Major & Degree)", "상태 (Status)"],
        [
            ["2025.09 – 2027.06", "[Grande École / University, France]", "Master's (석사) in [Field]", "졸업예정 (Expected)"],
            ["2022.09 – 2025.06", "[University, France]", "Bachelor's (학사) in [Field]", "졸업 (Graduated)"],
        ],
        [Mm(36), Mm(54), Mm(60), Mm(32)],
    )

    add_kr_section(
        "■ 경력 및 인턴십  (Experience & Internships)",
        ["기간 (Period)", "기업명 (Company)", "직무 및 주요 성과 (Role & Quantified Achievements)"],
        [
            [
                "2026.05 – 2026.08",
                "[Company Name, City]",
                "[Role] 인턴 (Intern) — [Ex. Led KPI dashboard automation (+18% efficiency) & collaborated across APAC/EU teams.]",
            ],
            [
                "2025.09 – 2026.04",
                "[Project / Association]",
                "[Role] — [Ex. Built web/data project using Python & SQL; managed €XXK budget and X partners.]",
            ],
        ],
        [Mm(36), Mm(44), Mm(102)],
    )

    add_kr_section(
        "■ 어학 및 자격증  (Languages & Certifications)",
        ["구분 (Category)", "시험 / 기술 (Test / Skill)", "점수 / 수준 (Score / Level)", "취득일 (Date)"],
        [
            ["한국어 (Korean)", "TOPIK (한국어능력시험)", "[Ex. Level 3 / Beginner]", "[YYYY.MM]"],
            ["영어 (English)", "TOEIC / IELTS / OPIc", "[Ex. TOEIC 930 / IELTS 7.5 — Fluent]", "[YYYY.MM]"],
            ["프랑스어 (French)", "Native Language", "원어민 (Native)", "—"],
            ["기술 (Technical)", "Tools & Stack", "[Ex. SQL, Python, Excel, Figma, Power BI]", "—"],
        ],
        [Mm(36), Mm(48), Mm(72), Mm(26)],
    )

    # 자기소개 (Brief Self-Introduction)
    p_intro_h = doc.add_paragraph()
    p_intro_h.paragraph_format.space_before = Pt(8)
    p_intro_h.paragraph_format.space_after = Pt(3)
    p_intro_h.paragraph_format.keep_with_next = True
    add_run(p_intro_h, "■ 자기소개  (Brief Self-Introduction)", font=kr_font, size=10, bold=True, color=COLOR_SLATE)

    intro_tbl = doc.add_table(rows=1, cols=1)
    intro_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(intro_tbl, color="1F2937", sz="6")
    set_col_widths(intro_tbl, [Mm(182)])
    set_row_height(intro_tbl.rows[0], 26.0)
    ic = intro_tbl.cell(0, 0)
    set_cell_margins(ic, top=60, bottom=60, left=80, right=80)
    add_run(
        ic.paragraphs[0],
        "[Ex. Résume en 4 à 6 lignes ton profil, ton intérêt concret pour le marché coréen / l'entreprise visée, un projet clé (avec lien portfolio/GitHub) et ta disponibilité de stage. Note : pour les scale-ups tech de Séoul/Pangyo recrutant sur Greenhouse/Lever, utilise plutôt l'alternative US/Canada ATS en anglais.]",
        font=kr_font,
        size=8.5,
        color=COLOR_HINT,
    )

    doc.save(out_path)


# =============================================================================
# 5. ALLEMAGNE & SUISSE — LEBENSLAUF (DACH)
# =============================================================================

def build_dach_lebenslauf(out_path: Path) -> None:
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Inches(0.65)
    sec.bottom_margin = Inches(0.65)
    sec.left_margin = Inches(0.65)
    sec.right_margin = Inches(0.65)
    font = "Calibri"

    # En-tête : titre LEBENSLAUF + coordonnées à gauche, cadre photo optionnelle à droite
    hdr_tbl = doc.add_table(rows=1, cols=2)
    hdr_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(hdr_tbl)
    set_col_widths(hdr_tbl, [Mm(136), Mm(41)])

    c_left, c_right = hdr_tbl.cell(0, 0), hdr_tbl.cell(0, 1)
    set_cell_margins(c_left, top=0, bottom=60, left=0, right=120)
    set_cell_margins(c_right, top=40, bottom=40, left=60, right=60)

    p_kicker = c_left.paragraphs[0]
    p_kicker.paragraph_format.space_before = Pt(0)
    p_kicker.paragraph_format.space_after = Pt(2)
    add_run(p_kicker, "LEBENSLAUF", font=font, size=10, bold=True, color=COLOR_MUTED)

    p_name = c_left.add_paragraph()
    p_name.paragraph_format.space_before = Pt(0)
    p_name.paragraph_format.space_after = Pt(4)
    add_run(p_name, "VORNAME NACHNAME", font=font, size=18, bold=True, color=COLOR_SLATE)

    for line in (
        "[Adresse, PLZ Ort, Land]  |  +33 6 XX XX XX XX",
        "email@university.edu  |  linkedin.com/in/yourprofile",
        "Geburtsdatum (optional): [TT.MM.JJJJ]  |  Staatsangehörigkeit: Französisch (EU)",
        "Verfügbarkeit: [MM/AAAA – MM/AAAA] — Pflichtpraktikum (Mandatory Internship)",
    ):
        p = c_left.add_paragraph()
        p.paragraph_format.space_before = Pt(0.5)
        p.paragraph_format.space_after = Pt(1)
        add_run(p, line, font=font, size=9.2, color=COLOR_MUTED)

    # Encadré photo discret à droite
    set_cell_shading(c_right, "F3F4F6")
    set_cell_borders(
        c_right,
        top=("dashed", "6", "6B7280"),
        bottom=("dashed", "6", "6B7280"),
        left=("dashed", "6", "6B7280"),
        right=("dashed", "6", "6B7280"),
    )
    c_right.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    p_ph = c_right.paragraphs[0]
    p_ph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_run(p_ph, "[Bewerbungsfoto\n– optional –]\n\n", font=font, size=8.5, bold=True, color=COLOR_MUTED)
    add_run(p_ph, "Portrait pro\n(facultatif en startup)", font=font, size=7.5, color=COLOR_HINT)

    def add_dach_section(heading: str, rows: list[tuple[str, str, list[str]]]) -> None:
        p_sec = doc.add_paragraph()
        p_sec.paragraph_format.space_before = Pt(10)
        p_sec.paragraph_format.space_after = Pt(4)
        p_sec.paragraph_format.keep_with_next = True
        set_paragraph_bottom_border(p_sec, color_hex="1F2937", size="8")
        add_run(p_sec, heading, font=font, size=10.5, bold=True, color=COLOR_SLATE)

        tbl = doc.add_table(rows=len(rows), cols=2)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        remove_table_borders(tbl)
        set_col_widths(tbl, [Mm(42), Mm(135)])

        for idx, (date_col, title_line, details) in enumerate(rows):
            c_d, c_b = tbl.cell(idx, 0), tbl.cell(idx, 1)
            set_cell_margins(c_d, top=40, bottom=55, left=0, right=80)
            set_cell_margins(c_b, top=40, bottom=55, left=40, right=0)
            if idx < len(rows) - 1:
                set_cell_borders(c_d, bottom=("single", "4", "E5E7EB"))
                set_cell_borders(c_b, bottom=("single", "4", "E5E7EB"))

            p_d = c_d.paragraphs[0]
            p_d.paragraph_format.space_before = Pt(0)
            p_d.paragraph_format.space_after = Pt(0)
            add_run(p_d, date_col, font=font, size=9.5, bold=True, color=COLOR_SLATE)

            p_t = c_b.paragraphs[0]
            p_t.paragraph_format.space_before = Pt(0)
            p_t.paragraph_format.space_after = Pt(2)
            add_run(p_t, title_line, font=font, size=10, bold=True, color=COLOR_INK)

            for detail in details:
                p_det = c_b.add_paragraph()
                p_det.paragraph_format.space_before = Pt(0.5)
                p_det.paragraph_format.space_after = Pt(1)
                p_det.paragraph_format.line_spacing = 1.12
                add_run(p_det, detail, font=font, size=9.5, color=COLOR_INK if not detail.startswith("[") else COLOR_HINT)

    add_dach_section(
        "BERUFSERFAHRUNG & PRAKTIKA",
        [
            (
                "05/2026 – 08/2026",
                "[Role Title] Praktikant (m/w/d) — [Company Name], [Stadt, Land]",
                [
                    "• Analyse und Optimierung von [Prozess / KPIs] mit einer Effizienzsteigerung von [+12 %].",
                    "• Erstellung automatisierter Reportings in Excel (VBA) und Power BI / SAP.",
                    "• Enge Zusammenarbeit mit internationalen Teams (DACH / Frankreich).",
                ],
            ),
            (
                "06/2025 – 08/2025",
                "[Role Title] Praktikant (m/w/d) — [Previous Company], [Stadt, Land]",
                [
                    "• Unterstützung im Tagesgeschäft im Bereich [Finance / Marketing / Supply Chain / IT].",
                    "• Eigenverantwortliche Durchführung von [Projekt] für [X] Kunden.",
                ],
            ),
        ],
    )

    add_dach_section(
        "AUSBILDUNG & STUDIUM",
        [
            (
                "09/2025 – 06/2027",
                "Master of Science (M.Sc.) / Master in Management — [Hochschule / Grande École], Frankreich",
                [
                    "Schwerpunkte: [Supply Chain Management, Corporate Finance, Data Analytics]",
                    "Aktueller Notendurchschnitt: [Top 15 % — Notenübersicht auf Anfrage]",
                ],
            ),
            (
                "09/2022 – 06/2025",
                "Bachelor of Science (B.Sc.) / Licence in [Fachrichtung] — [Universität], Frankreich",
                [
                    "Abschlussnote: [z. B. 1,7 deutsches Äquivalent / Mention Bien]",
                ],
            ),
        ],
    )

    add_dach_section(
        "KENNTNISSE & SPRACHEN",
        [
            (
                "Sprachen (CECRL)",
                "Französisch (Muttersprache)  |  Englisch (Verhandlungssicher — C1)",
                [
                    "Deutsch (Gute Kenntnisse — B2 / [Goethe-Zertifikat])  |  [Weitere Sprache] (B1)",
                ],
            ),
            (
                "IT-Kenntnisse",
                "MS Office (Excel VBA, PowerPoint), SQL, Python, Power BI, SAP (Grundkenntnisse)",
                [],
            ),
        ],
    )

    add_dach_section(
        "ENGAGEMENT & INTERESSEN",
        [
            (
                "09/2025 – heute",
                "[Studentische Initiative / Verein] — [Position], [Stadt]",
                [
                    "• Organisation von [Event / Projekt] mit [XXX+] Teilnehmenden.",
                    "Interessen: [Laufsport, Wirtschaftspolitik, Reisen].",
                ],
            ),
        ],
    )

    # Pied de page Ort, Datum + ligne de signature
    p_sig = doc.add_paragraph()
    p_sig.paragraph_format.space_before = Pt(14)
    p_sig.paragraph_format.space_after = Pt(0)
    p_sig.paragraph_format.tab_stops.add_tab_stop(Mm(177), WD_TAB_ALIGNMENT.RIGHT)
    add_run(p_sig, "[Ort], den [TT.MM.JJJJ]", font=font, size=9.5, color=COLOR_MUTED)
    add_run(p_sig, "\t______________________________\n", font=font, size=9.5, color=COLOR_MUTED)
    add_run(p_sig, "\tVorname Nachname", font=font, size=8.5, italic=True, color=COLOR_HINT)

    doc.save(out_path)


# =============================================================================
# 6A. THAÏLANDE — A4, PHOTO FORMELLE + TOEIC + 2 RÉFÉRENCES NOMINATIVES
# =============================================================================

def build_thailand(out_path: Path) -> None:
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Inches(0.55)
    sec.bottom_margin = Inches(0.55)
    sec.left_margin = Inches(0.6)
    sec.right_margin = Inches(0.6)
    font = "Calibri"
    right_tab = Mm(210) - Inches(1.2)

    hdr_tbl = doc.add_table(rows=1, cols=2)
    hdr_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(hdr_tbl)
    set_col_widths(hdr_tbl, [Mm(140), Mm(39)])
    set_row_height(hdr_tbl.rows[0], 45.0)

    c_left, c_right = hdr_tbl.cell(0, 0), hdr_tbl.cell(0, 1)
    set_cell_margins(c_left, top=0, bottom=30, left=0, right=120)
    set_cell_margins(c_right, top=35, bottom=35, left=45, right=45)
    c_left.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

    p_name = c_left.paragraphs[0]
    p_name.paragraph_format.space_before = Pt(0)
    p_name.paragraph_format.space_after = Pt(2)
    add_run(p_name, "FIRSTNAME LASTNAME", font=font, size=17, bold=True, color=COLOR_TEAL)

    p_loc = c_left.add_paragraph()
    p_loc.paragraph_format.space_before = Pt(0)
    p_loc.paragraph_format.space_after = Pt(2)
    add_run(
        p_loc,
        "Bangkok, Thailand (Relocating from France)  |  email@university.edu  |  +33 6 XX XX XX XX",
        font=font,
        size=9.2,
        color=COLOR_MUTED,
    )

    p_links = c_left.add_paragraph()
    p_links.paragraph_format.space_before = Pt(0)
    p_links.paragraph_format.space_after = Pt(2)
    add_run(
        p_links,
        "linkedin.com/in/yourprofile  |  LINE ID: [your_line_id — optional, helpful for local Thai HR]",
        font=font,
        size=9.0,
        color=COLOR_HINT,
    )

    p_meta = c_left.add_paragraph()
    p_meta.paragraph_format.space_before = Pt(0)
    p_meta.paragraph_format.space_after = Pt(0)
    add_run(
        p_meta,
        "Nationality: French  |  Availability: [May 2026 – Aug 2026]  |  Visa: Non-Immigrant ED / University Internship Agreement",
        font=font,
        size=9.0,
        italic=True,
        color=COLOR_TEAL,
    )

    set_cell_shading(c_right, "F3F6F7")
    set_cell_borders(
        c_right,
        top=("dashed", "6", "0F4C5C"),
        bottom=("dashed", "6", "0F4C5C"),
        left=("dashed", "6", "0F4C5C"),
        right=("dashed", "6", "0F4C5C"),
    )
    c_right.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    p_ph = c_right.paragraphs[0]
    p_ph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_run(p_ph, "Formal Photo\n3.5 × 4.5 cm\n", font=font, size=8, bold=True, color=COLOR_TEAL)
    add_run(p_ph, "[Optional for\nWestern MNCs]", font=font, size=7.2, color=COLOR_HINT)

    # EDUCATION (GPA + TOEIC)
    add_ats_section_heading(doc, "EDUCATION", font=font, size=10.5, color=COLOR_TEAL, border_hex="0F4C5C")
    add_ats_split_line(doc, "[Name of Grande École / University] — City, France", "Sept 2025 – June 2027", right_tab, font=font, size=10, space_before=2)
    add_ats_split_line(
        doc,
        "Master of Science (M.Sc.) / Master in Management in [Field] — GPA equiv.: [3.70/4.00]",
        "Expected: June 2027",
        right_tab,
        font=font,
        size=9.5,
        left_bold=False,
        left_italic=True,
        right_italic=True,
        space_before=0,
        space_after=2,
    )
    add_ats_bullet(doc, "Key Coursework: International Supply Chain, Hospitality & APAC Operations, Corporate Finance, Data Analytics.", font=font, size=9.5)
    add_ats_bullet(doc, "English Proficiency: TOEIC [935/990] (widely recognised in Thailand) / IELTS [7.5].", font=font, size=9.5)

    add_ats_split_line(doc, "[Previous University] — Bachelor's Degree (B.S. / B.A.) in [Field]", "Sept 2022 – June 2025", right_tab, font=font, size=10, space_before=3)

    # EXPERIENCE
    add_ats_section_heading(doc, "EXPERIENCE", font=font, size=10.5, color=COLOR_TEAL, border_hex="0F4C5C")
    add_ats_split_line(doc, "[Role Title] Intern — [Company Name], City, Country", "May 2026 – Aug 2026", right_tab, font=font, size=10, space_before=2)
    add_ats_bullet(doc, "Analysed commercial & operational KPIs across [X] accounts, contributing to [+14%] process efficiency.", font=font, size=9.5)
    add_ats_bullet(doc, "Built weekly Excel & Power BI dashboards for senior management, reducing manual reporting time by [-35%].", font=font, size=9.5)
    add_ats_bullet(doc, "Collaborated with multicultural teams across Europe and Asia to deliver [project] ahead of deadline.", font=font, size=9.5)

    add_ats_split_line(doc, "[Role Title] — [Student Association / Previous Company], City, France", "Sept 2025 – Apr 2026", right_tab, font=font, size=10, space_before=4)
    add_ats_bullet(doc, "Coordinated [event / partnership campaign] with [X] corporate sponsors and [200+] participants.", font=font, size=9.5)

    # SKILLS & LANGUAGES
    add_ats_section_heading(doc, "SKILLS & LANGUAGES", font=font, size=10.5, color=COLOR_TEAL, border_hex="0F4C5C")
    for label, val in (
        ("Technical Tools: ", "Excel (Pivot Tables, VBA), Power BI, SQL, Python, Salesforce, Canva, Google Workspace."),
        ("Languages: ", "French (Native), English (Fluent — TOEIC [935/990]), Thai ([Basic / Conversational — Optional])."),
    ):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(1.5)
        p.paragraph_format.space_after = Pt(1.5)
        add_run(p, label, font=font, size=9.5, bold=True)
        add_run(p, val, font=font, size=9.5)

    # REFERENCES (2 références nominatives attendues en Thaïlande)
    add_ats_section_heading(doc, "REFERENCES (2 NAMED REFERENCES — STANDARD IN THAILAND)", font=font, size=10.5, color=COLOR_TEAL, border_hex="0F4C5C")
    for ref_title, ref_contact in (
        ("1. [Full Name] — [Job Title / Manager], [Company Name]", "Email: [manager@company.com]  |  Phone: [+33 X XX XX XX XX]"),
        ("2. [Full Name] — [Academic Advisor / Professor], [University Name]", "Email: [professor@university.edu]  |  Phone: [+33 X XX XX XX XX]"),
    ):
        p_r1 = doc.add_paragraph()
        p_r1.paragraph_format.space_before = Pt(2)
        p_r1.paragraph_format.space_after = Pt(0.5)
        add_run(p_r1, ref_title, font=font, size=9.5, bold=True)
        p_r2 = doc.add_paragraph()
        p_r2.paragraph_format.space_before = Pt(0)
        p_r2.paragraph_format.space_after = Pt(2.5)
        add_run(p_r2, ref_contact, font=font, size=9.0, color=COLOR_HINT)

    doc.save(out_path)


# =============================================================================
# 6B. MALAISIE — A4, COMMONWEALTH / UK 1 COLONNE ATS-FRIENDLY (0 TABLEAU)
# =============================================================================

def build_malaysia(out_path: Path) -> None:
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Inches(0.6)
    sec.bottom_margin = Inches(0.6)
    sec.left_margin = Inches(0.65)
    sec.right_margin = Inches(0.65)
    font = "Calibri"
    right_tab = Mm(210) - Inches(1.3)

    p_name = doc.add_paragraph()
    p_name.paragraph_format.space_before = Pt(0)
    p_name.paragraph_format.space_after = Pt(2)
    add_run(p_name, "FIRSTNAME LASTNAME", font=font, size=17, bold=True, color=COLOR_NAVY)

    p_contact = doc.add_paragraph()
    p_contact.paragraph_format.space_before = Pt(0)
    p_contact.paragraph_format.space_after = Pt(1.5)
    add_run(
        p_contact,
        "Kuala Lumpur / Penang, Malaysia (Relocating)  |  +33 6 XX XX XX XX  |  email@university.edu  |  linkedin.com/in/yourprofile",
        font=font,
        size=9.5,
        color=COLOR_MUTED,
    )

    p_status = doc.add_paragraph()
    p_status.paragraph_format.space_before = Pt(0)
    p_status.paragraph_format.space_after = Pt(3)
    add_run(
        p_status,
        "Availability / Notice: [Immediate / May – Oct 2026]  |  Visa Status: [Student Pass / Intern Pass via University Agreement]  |  Expected Salary: [Include ONLY if requested in job ad]",
        font=font,
        size=9.0,
        italic=True,
        color=COLOR_NAVY,
    )

    # PERSONAL PROFILE
    add_ats_section_heading(doc, "PERSONAL PROFILE", font=font, size=10.5, color=COLOR_NAVY, border_hex="1B365D")
    p_prof = doc.add_paragraph()
    p_prof.paragraph_format.space_before = Pt(2)
    p_prof.paragraph_format.space_after = Pt(4)
    p_prof.paragraph_format.line_spacing = 1.15
    add_run(
        p_prof,
        "Multilingual Master's student specialising in [Finance / Supply Chain / Tech / Marketing], seeking a [4–6 month] internship in Malaysia. Strong analytical foundation paired with international project delivery and high adaptability in regional APAC hubs.",
        font=font,
        size=10,
    )

    # EDUCATION (CGPA)
    add_ats_section_heading(doc, "EDUCATION", font=font, size=10.5, color=COLOR_NAVY, border_hex="1B365D")
    add_ats_split_line(doc, "[Name of Grande École / University] — City, France", "Sept 2025 – June 2027", right_tab, font=font, size=10, space_before=3)
    add_ats_split_line(
        doc,
        "Master of Science (MSc) / Master in Management — CGPA Equivalent: [3.70 / 4.00] (First-Class / 2:1 Hons equiv.)",
        "Expected: June 2027",
        right_tab,
        font=font,
        size=9.5,
        left_bold=False,
        left_italic=True,
        right_italic=True,
        space_before=0,
        space_after=2,
    )
    add_ats_bullet(doc, "Key Modules: Regional Trade & Operations, Corporate Finance, Business Analytics (SQL, Power BI).", font=font, size=9.5)

    add_ats_split_line(doc, "[Previous University] — Bachelor's Degree (Hons) in [Field] (CGPA equiv.: [3.60 / 4.00])", "Sept 2022 – June 2025", right_tab, font=font, size=10, space_before=4)

    # EXPERIENCE
    add_ats_section_heading(doc, "EXPERIENCE", font=font, size=10.5, color=COLOR_NAVY, border_hex="1B365D")
    add_ats_split_line(doc, "[Role Title] Intern — [Company Name], City, Country", "May 2026 – Aug 2026", right_tab, font=font, size=10, space_before=3)
    add_ats_bullet(doc, "Analysed regional KPIs across [X] business units, supporting a [+15%] improvement in forecast accuracy.", font=font, size=9.5)
    add_ats_bullet(doc, "Organised weekly stakeholder reporting and automated Power BI dashboards, saving [5] hours per week.", font=font, size=9.5)
    add_ats_bullet(doc, "Coordinated with cross-border teams in Europe and Southeast Asia to deliver [programme] on time.", font=font, size=9.5)

    add_ats_split_line(doc, "[Role Title] — [Organisation / Previous Internship], City, France", "Sept 2025 – Apr 2026", right_tab, font=font, size=10, space_before=4)
    add_ats_bullet(doc, "Managed [X] partner accounts and led [campaign / project] reaching [300+] stakeholders.", font=font, size=9.5)

    # SKILLS & LANGUAGES (Multilingue mis en avant)
    add_ats_section_heading(doc, "SKILLS & LANGUAGES", font=font, size=10.5, color=COLOR_NAVY, border_hex="1B365D")
    for label, val in (
        ("Languages (Key Asset in MY): ", "English (Fluent — IELTS [7.5] / C1), French (Native), [Mandarin / Bahasa Melayu / Spanish: Basic–Intermediate]."),
        ("Technical & Analytical: ", "Excel (VBA, Pivot Tables), Power BI, SQL, Python, Salesforce, SAP (Basic), Google Analytics."),
    ):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(1.5)
        p.paragraph_format.space_after = Pt(1.5)
        add_run(p, label, font=font, size=9.5, bold=True)
        add_run(p, val, font=font, size=9.5)

    # REFERENCES
    add_ats_section_heading(doc, "REFERENCES", font=font, size=10.5, color=COLOR_NAVY, border_hex="1B365D")
    p_ref = doc.add_paragraph()
    p_ref.paragraph_format.space_before = Pt(2)
    p_ref.paragraph_format.space_after = Pt(0)
    add_run(p_ref, "Available upon request.", font=font, size=10, italic=True, color=COLOR_MUTED)

    doc.save(out_path)


# =============================================================================
# 6C. VIETNAM — A4, 1 PAGE ÉTUDIANT, PHOTO + CAREER OBJECTIVE EN TÊTE
# =============================================================================

def build_vietnam(out_path: Path) -> None:
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Inches(0.55)
    sec.bottom_margin = Inches(0.55)
    sec.left_margin = Inches(0.6)
    sec.right_margin = Inches(0.6)
    font = "Calibri"
    right_tab = Mm(210) - Inches(1.2)

    hdr_tbl = doc.add_table(rows=1, cols=2)
    hdr_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(hdr_tbl)
    set_col_widths(hdr_tbl, [Mm(140), Mm(39)])
    set_row_height(hdr_tbl.rows[0], 43.0)

    c_left, c_right = hdr_tbl.cell(0, 0), hdr_tbl.cell(0, 1)
    set_cell_margins(c_left, top=0, bottom=25, left=0, right=120)
    set_cell_margins(c_right, top=30, bottom=30, left=45, right=45)
    c_left.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

    p_name = c_left.paragraphs[0]
    p_name.paragraph_format.space_before = Pt(0)
    p_name.paragraph_format.space_after = Pt(2)
    add_run(p_name, "FIRSTNAME LASTNAME", font=font, size=17, bold=True, color=COLOR_TEAL)

    p_c1 = c_left.add_paragraph()
    p_c1.paragraph_format.space_before = Pt(0)
    p_c1.paragraph_format.space_after = Pt(2)
    add_run(
        p_c1,
        "Ho Chi Minh City / Hanoi, Vietnam (Relocating)  |  email@university.edu  |  WhatsApp: +33 6 XX XX XX XX",
        font=font,
        size=9.2,
        color=COLOR_MUTED,
    )

    p_c2 = c_left.add_paragraph()
    p_c2.paragraph_format.space_before = Pt(0)
    p_c2.paragraph_format.space_after = Pt(0)
    add_run(
        p_c2,
        "linkedin.com/in/yourprofile  |  Nationality: French  |  Availability: [May – Aug 2026]  |  University Internship Agreement",
        font=font,
        size=9.0,
        italic=True,
        color=COLOR_TEAL,
    )

    set_cell_shading(c_right, "F3F6F7")
    set_cell_borders(
        c_right,
        top=("dashed", "6", "0F4C5C"),
        bottom=("dashed", "6", "0F4C5C"),
        left=("dashed", "6", "0F4C5C"),
        right=("dashed", "6", "0F4C5C"),
    )
    c_right.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    p_ph = c_right.paragraphs[0]
    p_ph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_run(p_ph, "Formal Photo\n3 × 4 cm\n", font=font, size=8, bold=True, color=COLOR_TEAL)
    add_run(p_ph, "[Standard in\nVietnam]", font=font, size=7.2, color=COLOR_HINT)

    # CAREER OBJECTIVE (immédiatement en haut)
    add_ats_section_heading(doc, "CAREER OBJECTIVE", font=font, size=10.5, color=COLOR_TEAL, border_hex="0F4C5C")
    p_obj = doc.add_paragraph()
    p_obj.paragraph_format.space_before = Pt(2)
    p_obj.paragraph_format.space_after = Pt(3)
    p_obj.paragraph_format.line_spacing = 1.14
    add_run(
        p_obj,
        "Driven Master's student in [Tech / Business / Supply Chain / Marketing] seeking a [4–6 month] internship in Ho Chi Minh City or Hanoi ([Month YYYY – Month YYYY]). Passionate about Vietnam's fast-growing digital & manufacturing ecosystem, ready to contribute data-driven execution from day one.",
        font=font,
        size=9.8,
    )

    # EDUCATION (GPA + bourses)
    add_ats_section_heading(doc, "EDUCATION", font=font, size=10.5, color=COLOR_TEAL, border_hex="0F4C5C")
    add_ats_split_line(doc, "[Name of Grande École / University] — City, France", "Sept 2025 – June 2027", right_tab, font=font, size=10, space_before=2)
    add_ats_split_line(
        doc,
        "Master of Science (M.Sc.) / Master in Management in [Field] — GPA equiv.: [3.75/4.00]",
        "Expected: June 2027",
        right_tab,
        font=font,
        size=9.5,
        left_bold=False,
        left_italic=True,
        right_italic=True,
        space_before=0,
        space_after=2,
    )
    add_ats_bullet(doc, "Honors & Scholarships: [Merit Scholarship / Mobility Grant / Top 10% of Cohort].", font=font, size=9.5)
    add_ats_split_line(doc, "[Previous University] — Bachelor's Degree in [Field] (GPA equiv.: [3.65/4.00])", "Sept 2022 – June 2025", right_tab, font=font, size=10, space_before=3)

    # EXPERIENCE & INTERNSHIPS
    add_ats_section_heading(doc, "EXPERIENCE & INTERNSHIPS", font=font, size=10.5, color=COLOR_TEAL, border_hex="0F4C5C")
    add_ats_split_line(doc, "[Role Title] Intern — [Company Name], City, Country", "May 2026 – Aug 2026", right_tab, font=font, size=10, space_before=2)
    add_ats_bullet(doc, "Analyzed customer & supply KPIs across [X] product lines, driving [+16%] operational efficiency.", font=font, size=9.5)
    add_ats_bullet(doc, "Built automated reporting tools in Excel, SQL & Power BI, saving [6] hours/week for regional leads.", font=font, size=9.5)
    add_ats_bullet(doc, "Supported international product launch across [X] channels in close coordination with tech & business teams.", font=font, size=9.5)

    # ACTIVITIES & PROJECTS
    add_ats_section_heading(doc, "ACTIVITIES & PROJECTS", font=font, size=10.5, color=COLOR_TEAL, border_hex="0F4C5C")
    add_ats_split_line(doc, "[Student Club / Applied Tech or Business Project] — [Role]", "Sept 2025 – Present", right_tab, font=font, size=10, space_before=2)
    add_ats_bullet(doc, "Led a team of [X] students delivering [project / case competition / event] for [250+] participants.", font=font, size=9.5)
    add_ats_bullet(doc, "Built [portfolio app / market entry study for ASEAN] using [Python / Figma / Excel].", font=font, size=9.5)

    # CERTIFICATIONS & LANGUAGES (IELTS / TOEIC / DET mis en valeur)
    add_ats_section_heading(doc, "CERTIFICATIONS & LANGUAGES", font=font, size=10.5, color=COLOR_TEAL, border_hex="0F4C5C")
    for label, val in (
        ("English Scores: ", "IELTS [7.5]  /  TOEIC [930/990]  /  Duolingo English Test [135] (Fluent — C1)."),
        ("Other Languages: ", "French (Native), Vietnamese ([Beginner — Optional bonus])."),
        ("Technical & Certificates: ", "SQL, Python, Excel VBA, Power BI, Google Analytics / [Coursera / AWS Certificate]."),
    ):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(1.5)
        p.paragraph_format.space_after = Pt(1.5)
        add_run(p, label, font=font, size=9.5, bold=True)
        add_run(p, val, font=font, size=9.5)

    doc.save(out_path)


# =============================================================================
# 6D. INDONÉSIE — A4, HYBRIDE ATS 1 COLONNE, IPK/4.00 & STUDENT LEADERSHIP
# =============================================================================

def build_indonesia(out_path: Path) -> None:
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Inches(0.58)
    sec.bottom_margin = Inches(0.58)
    sec.left_margin = Inches(0.62)
    sec.right_margin = Inches(0.62)
    font = "Calibri"
    right_tab = Mm(210) - Inches(1.24)

    # En-tête 100 % ATS 1 colonne (sans religion ni statut marital)
    p_name = doc.add_paragraph()
    p_name.paragraph_format.space_before = Pt(0)
    p_name.paragraph_format.space_after = Pt(2)
    add_run(p_name, "FIRSTNAME LASTNAME", font=font, size=17, bold=True, color=COLOR_SLATE)

    p_contact = doc.add_paragraph()
    p_contact.paragraph_format.space_before = Pt(0)
    p_contact.paragraph_format.space_after = Pt(1.5)
    add_run(
        p_contact,
        "Jakarta / Bali, Indonesia (Relocating)  |  +33 6 XX XX XX XX (WhatsApp)  |  email@university.edu  |  linkedin.com/in/yourprofile",
        font=font,
        size=9.3,
        color=COLOR_MUTED,
    )

    p_note = doc.add_paragraph()
    p_note.paragraph_format.space_before = Pt(0)
    p_note.paragraph_format.space_after = Pt(4)
    add_run(
        p_note,
        "Nationality: French  |  Availability: [May 2026 – Aug 2026]  |  University Internship Agreement  [Note: Do NOT add religion or marital status for startups & MNCs]",
        font=font,
        size=8.8,
        italic=True,
        color=COLOR_HINT,
    )

    # EDUCATION (GPA / IPK out of 4.00)
    add_ats_section_heading(doc, "EDUCATION", font=font, size=10.5, color=COLOR_SLATE, border_hex="1F2937")
    add_ats_split_line(doc, "[Name of Grande École / University] — City, France", "Sept 2025 – June 2027", right_tab, font=font, size=10, space_before=3)
    add_ats_split_line(
        doc,
        "Master of Science (M.Sc.) / Master in Management in [Field] — GPA / IPK Equivalent: [3.75 / 4.00]",
        "Expected: June 2027",
        right_tab,
        font=font,
        size=9.5,
        left_bold=False,
        left_italic=True,
        right_italic=True,
        space_before=0,
        space_after=2,
    )
    add_ats_bullet(doc, "Relevant Coursework: Southeast Asia Business Strategy, Digital Growth, Corporate Finance, Data Analytics.", font=font, size=9.5)

    add_ats_split_line(doc, "[Previous University] — Bachelor's Degree in [Field] (GPA / IPK Equivalent: [3.65 / 4.00])", "Sept 2022 – June 2025", right_tab, font=font, size=10, space_before=3)

    # EXPERIENCE & INTERNSHIPS
    add_ats_section_heading(doc, "EXPERIENCE & INTERNSHIPS", font=font, size=10.5, color=COLOR_SLATE, border_hex="1F2937")
    add_ats_split_line(doc, "[Role Title] Intern — [Company Name], City, Country", "May 2026 – Aug 2026", right_tab, font=font, size=10, space_before=3)
    add_ats_bullet(doc, "Executed data analysis across [X] commercial channels, increasing conversion rate by [+18%].", font=font, size=9.5)
    add_ats_bullet(doc, "Automated weekly KPI tracking using SQL, Excel & Power BI, cutting reporting overhead by [-35%].", font=font, size=9.5)
    add_ats_bullet(doc, "Collaborated with Product, Ops, and Marketing teams to ship [project] across [X] markets.", font=font, size=9.5)

    add_ats_split_line(doc, "[Role Title] Intern — [Previous Company], City, Country", "June 2025 – Aug 2025", right_tab, font=font, size=10, space_before=4)
    add_ats_bullet(doc, "Conducted market benchmark across [X] competitors and presented recommendations to leadership.", font=font, size=9.5)

    # ORGANIZATIONAL & STUDENT LEADERSHIP (très valorisé par les RH indonésiens)
    add_ats_section_heading(doc, "ORGANIZATIONAL & STUDENT LEADERSHIP", font=font, size=10.5, color=COLOR_SLATE, border_hex="1F2937")
    add_ats_split_line(doc, "[Head of Partnerships / Vice President] — [Student Organization], France", "Sept 2025 – Present", right_tab, font=font, size=10, space_before=3)
    add_ats_bullet(doc, "Managed a committee of [12] students and secured [€15,000] in sponsorships (+[25%] YoY).", font=font, size=9.5)
    add_ats_bullet(doc, "Organized [international conference / charity project] welcoming [400+] students and speakers.", font=font, size=9.5)

    add_ats_split_line(doc, "[Project Lead / Volunteer] — [Campus Initiative or NGO]", "Sept 2024 – June 2025", right_tab, font=font, size=10, space_before=4)
    add_ats_bullet(doc, "Mentored [20+] incoming international students on academic onboarding and cross-cultural integration.", font=font, size=9.5)

    # SKILLS & CERTIFICATIONS
    add_ats_section_heading(doc, "SKILLS & CERTIFICATIONS", font=font, size=10.5, color=COLOR_SLATE, border_hex="1F2937")
    for label, val in (
        ("Technical Skills: ", "Excel (VBA, Pivot Tables), SQL, Python, Power BI, Tableau, Figma, Google Analytics."),
        ("Languages: ", "English (Fluent — IELTS [7.5] / TOEFL iBT [105]), French (Native), Bahasa Indonesia ([Basic — Optional])."),
        ("Certifications: ", "[Google Data Analytics / Bloomberg Market Concepts / HubSpot / AWS Cloud Practitioner]."),
    ):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(1.5)
        p.paragraph_format.space_after = Pt(1.5)
        add_run(p, label, font=font, size=9.5, bold=True)
        add_run(p, val, font=font, size=9.5)

    doc.save(out_path)


def main() -> None:
    TEMPLATES_DIR.mkdir(parents=True, exist_ok=True)

    # Nettoie l'ancien fichier générique SEA s'il existe encore
    legacy_sea = TEMPLATES_DIR / "CapStage_CV_Asie_Sud_Est.docx"
    if legacy_sea.exists():
        legacy_sea.unlink()
        print(f"  [CLEAN] Ancien fichier supprimé : {legacy_sea.relative_to(ROOT_DIR)}")

    builders = [
        ("CapStage_CV_US_Canada_ATS.docx", build_us_canada),
        ("CapStage_CV_UK_Australia.docx", build_uk_australia),
        ("CapStage_CV_Japon_Rirekisho.docx", build_japan_rirekisho),
        ("CapStage_CV_Coree_Iryeokseo.docx", build_korea_iryeokseo),
        ("CapStage_CV_DACH_Lebenslauf.docx", build_dach_lebenslauf),
        ("CapStage_CV_Thailande.docx", build_thailand),
        ("CapStage_CV_Malaisie.docx", build_malaysia),
        ("CapStage_CV_Vietnam.docx", build_vietnam),
        ("CapStage_CV_Indonesie.docx", build_indonesia),
    ]
    for filename, builder in builders:
        out_path = TEMPLATES_DIR / filename
        builder(out_path)
        size_kb = out_path.stat().st_size / 1024
        print(f"  [OK] {out_path.relative_to(ROOT_DIR)} ({out_path.stat().st_size:,} bytes / {size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
