"""Tests for publication-quality PDF report data building, security, fallback, and rendering."""
from __future__ import annotations

import json
import logging
import pathlib
import sys
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from httpx import AsyncClient
from pypdf import PdfReader

from app.services import export_service
from app.services.report_data_builder import (
    ReportDocument,
    build_report_document,
    sanitize_http_url,
)


def _make_report(**overrides: object) -> SimpleNamespace:
    defaults: dict[str, object] = {
        "id": "rep-1234",
        "run_id": "2a78418c-5d9d-45b5-acec-dd47c1db294a",
        "version_number": 1,
        "research_question": "What is the impact of firecrackers on Delhi air quality?",
        "executive_summary": "Firecracker smoke elevates PM2.5 sharply [SOURCE 1].",
        "key_findings": json.dumps([
            "Particulate concentrations rise above safe limits [SOURCE 1].",
        ]),
        "evidence_used": json.dumps([]),
        "observations": "Winter meteorology traps pollutants near ground level.",
        "contradictions": None,
        "limitations": "Short monitoring window limits causal attribution.",
        "sources": json.dumps([
            {
                "source_label": "[SOURCE 1]",
                "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4220320/",
                "title": "Potential impact of fireworks on respiratory health",
            }
        ]),
        "review_status": "verified",
        "generated_at": datetime(2026, 11, 15, 6, 4, 40, tzinfo=timezone.utc),
        "confidence_score": 0.86,
    }
    defaults.update(overrides)
    return SimpleNamespace(**defaults)


def _weasyprint_runtime_ready() -> bool:
    try:
        export_service._get_weasyprint_resources()
        return True
    except Exception:
        return False


# ── Source deduplication & citation normalization ─────────────────────────────

def test_dedup_doi_merges_lung_india_and_pmc_copies() -> None:
    """DOI duplicates (e.g. Lung India LWW & PMC version) merge into one cited entry."""
    report = _make_report(
        executive_summary="Respiratory visits spike after fireworks [SOURCE 1].",
        key_findings=json.dumps([
            "Fine particles worsen asthma exacerbations [SOURCE 2].",
        ]),
        sources=json.dumps([
            {
                "source_label": "[SOURCE 1]",
                "url": "https://journals.lww.com/lungindia/fulltext/2014/31040/potential_impact.aspx",
                "title": "Potential impact of fireworks on respiratory health",
                "excerpt": "Lung India 2014. doi: 10.4103/0970-2113.142124.",
            },
            {
                "source_label": "[SOURCE 2]",
                "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4220320/",
                "title": "Potential impact of fireworks on respiratory health",
                "excerpt": "PMCID: PMC4220320 PMID: 25378850 doi: 10.4103/0970-2113.142124",
            },
        ]),
    )

    doc: ReportDocument = build_report_document(report)
    assert doc.sources_reviewed_count == 1
    assert doc.cited_count == 1
    assert len(doc.cited_sources) == 1
    assert len(doc.additional_sources) == 0
    assert doc.cited_sources[0].number == 1
    assert "pmc.ncbi.nlm.nih.gov" in (doc.cited_sources[0].url or "")

    summary_cites = [seg.citation_number for seg in doc.executive_summary_blocks[0].segments if seg.citation_number]
    finding_cites = [seg.citation_number for seg in doc.key_findings[0].segments if seg.citation_number]
    assert summary_cites == [1]
    assert finding_cites == [1]


def test_dedup_pmc_vs_frontiers_by_scholarly_title() -> None:
    """Identical scholarly articles mirrored on PMC and Frontiers deduplicate cleanly."""
    shared_title = (
        "Estimates of air pollution in Delhi from the burning of firecrackers during the festival of Diwali"
    )
    report = _make_report(
        executive_summary="Peak SO2 and PM10 were measured across monitoring stations [SOURCE 1] [SOURCE 2].",
        key_findings=json.dumps(["Concentrations exceed WHO limits [SOURCE 2]."]),
        sources=json.dumps([
            {
                "source_label": "[SOURCE 1]",
                "url": "https://www.frontiersin.org/articles/10.3389/fenvs.2018.00001/full",
                "title": shared_title,
            },
            {
                "source_label": "[SOURCE 2]",
                "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6089419/",
                "title": shared_title,
            },
        ]),
    )

    doc = build_report_document(report)
    assert doc.sources_reviewed_count == 1
    assert doc.cited_count == 1
    cites = [seg.citation_number for seg in doc.executive_summary_blocks[0].segments if seg.citation_number]
    assert cites == [1]


def test_fallback_titles_for_url_only_and_generic_titles() -> None:
    """URL-only and generic anti-bot/brand titles fall back to readable domain + slug titles."""
    report = _make_report(
        executive_summary="Smoke infiltrates indoor air [SOURCE 1] and affects eyes [SOURCE 2] [SOURCE 3].",
        key_findings=json.dumps([]),
        sources=json.dumps([
            {
                "source_label": "[SOURCE 1]",
                "url": "https://uphelp.org/dangers-of-structure-fire-smoke/",
                "title": "Checking your browser",
            },
            {
                "source_label": "[SOURCE 2]",
                "url": "https://www.netmeds.com/health-library/post/firecrackers-and-asthma-care",
                "title": "Netmeds",
            },
            {
                "source_label": "[SOURCE 3]",
                "url": "https://example.org/reports/air-quality-index-trends",
                "title": "https://example.org/reports/air-quality-index-trends",
            },
        ]),
    )

    doc = build_report_document(report)
    titles = [s.title for s in doc.cited_sources]
    assert titles[0] == "uphelp.org \u2013 Dangers of Structure Fire Smoke"
    assert titles[1] == "netmeds.com \u2013 Firecrackers and Asthma Care"
    assert titles[2] == "example.org \u2013 Air Quality Index Trends"


def test_multi_source_citation_groups_and_out_of_range_dropped(caplog: pytest.LogCaptureFixture) -> None:
    """Multi-source groups remap cleanly; out-of-range citation indices drop silently and log warning."""
    report = _make_report(
        executive_summary="Observed in two studies [SOURCE 2, SOURCE 3] and unverified claim [SOURCE 99].",
        key_findings=json.dumps([
            "Repeated duplicate citations collapse in group [SOURCE 1, SOURCE 2, SOURCE 42].",
        ]),
        sources=json.dumps([
            {
                "source_label": "[SOURCE 1]",
                "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4220320/",
                "title": "Potential impact of fireworks on respiratory health",
            },
            {
                "source_label": "[SOURCE 2]",
                "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4220320/?utm_source=test",
                "title": "Potential impact of fireworks on respiratory health",
            },
            {
                "source_label": "[SOURCE 3]",
                "url": "https://www.who.int/news-room/fact-sheets/ambient-air-quality",
                "title": "WHO Ambient Air Quality Guidelines",
            },
        ]),
    )

    with caplog.at_level(logging.WARNING):
        doc = build_report_document(report)

    assert sorted(doc.dropped_invalid_citations) == [42, 99]
    assert any("out-of-range citation" in rec.message for rec in caplog.records)

    summary_segs = doc.executive_summary_blocks[0].segments
    summary_cites = [(seg.citation_number, seg.href) for seg in summary_segs if seg.citation_number]
    # SOURCE 2 -> canon 0 -> [1]; SOURCE 3 -> canon 1 -> [2]; 99 dropped without stray space before '.'
    assert summary_cites == [(1, "#ref-1"), (2, "#ref-2")]
    rendered_text = "".join(f"[{s.citation_number}]" if s.citation_number else s.text for s in summary_segs)
    assert "unverified claim." in rendered_text

    finding_cites = [seg.citation_number for seg in doc.key_findings[0].segments if seg.citation_number]
    assert finding_cites == [1]


def test_cited_vs_additional_sources_have_contiguous_numbering() -> None:
    """Only cited sources appear in the main numbered list with zero numbering gaps."""
    report = _make_report(
        executive_summary="Primary finding relies on [SOURCE 2] and [SOURCE 4].",
        key_findings=json.dumps([]),
        sources=json.dumps([
            {"source_label": "[SOURCE 1]", "url": "https://example.org/unused-one", "title": "Unused One"},
            {"source_label": "[SOURCE 2]", "url": "https://example.org/cited-first", "title": "Cited First"},
            {"source_label": "[SOURCE 3]", "url": "https://example.org/unused-two", "title": "Unused Two"},
            {"source_label": "[SOURCE 4]", "url": "https://example.org/cited-second", "title": "Cited Second"},
        ]),
    )

    doc = build_report_document(report)
    assert [s.number for s in doc.cited_sources] == [1, 2]
    assert [s.title for s in doc.cited_sources] == ["Cited First", "Cited Second"]
    assert all(s.number is None for s in doc.additional_sources)
    assert [s.title for s in doc.additional_sources] == ["Unused One", "Unused Two"]


def test_zero_sources_long_title_and_markdown_table() -> None:
    """Zero-source reports, 150+ char titles, and markdown numeric tables normalize cleanly."""
    long_title = (
        "Comparative Longitudinal Assessment of Urban Fine Particulate Matter (PM2.5), Black Carbon Aerosols, "
        "and Acute Pediatric Respiratory Hospitalizations Across South Asian Megacities During Seasonal Events"
    )
    assert len(long_title) > 150

    report = _make_report(
        research_question=long_title,
        executive_summary="No external sources were attached.",
        key_findings=json.dumps([]),
        observations=(
            "Comparison by monitoring station:\n\n"
            "| Station | Baseline | Peak | Delta |\n"
            "| --- | ---: | ---: | ---: |\n"
            "| Anand Vihar | 145.2 | 682.4 | +370% |\n"
            "| RK Puram | 112.0 | 498.5 | +345% |\n"
        ),
        sources=json.dumps([]),
    )

    doc = build_report_document(report)
    assert doc.sources_reviewed_count == 0
    assert doc.cited_count == 0
    assert doc.title == long_title
    assert len(doc.short_title) <= 62
    assert doc.short_title.endswith("...")
    assert len(doc.observations_blocks) == 2
    assert doc.observations_blocks[1].kind == "table"
    table = doc.observations_blocks[1].table
    assert table is not None
    assert table.headers == ["Station", "Baseline", "Peak", "Delta"]
    assert table.numeric_columns == [False, True, True, True]


# ── Security controls: XSS autoescape, URL scheme sanitization, url_fetcher ──

def test_xss_autoescape_and_http_url_filtering() -> None:
    """Jinja2 template escapes HTML/script payloads and builder drops non-HTTP schemes."""
    assert sanitize_http_url("javascript:alert(1)") is None
    assert sanitize_http_url("data:text/html,<script>alert(1)</script>") is None
    assert sanitize_http_url("file:///etc/passwd") is None
    assert sanitize_http_url("https://example.org/paper") == "https://example.org/paper"

    report = _make_report(
        research_question='Impact <script>alert("xss")</script> Study',
        executive_summary='Summary with <img src=x onerror=alert(1)> [SOURCE 1] [SOURCE 2]',
        sources=json.dumps([
            {"source_label": "[SOURCE 1]", "url": "javascript:alert(1)", "title": "<b>Evil Script</b>"},
            {"source_label": "[SOURCE 2]", "url": "https://example.org/safe", "title": "<script>bad()</script> Safe Title"},
        ]),
    )
    doc = build_report_document(report)
    assert doc.cited_sources[0].url is None
    assert doc.cited_sources[1].url == "https://example.org/safe"

    html_rendered = export_service._get_report_template().render(doc=doc)
    assert "<script>" not in html_rendered
    assert "&lt;script&gt;" in html_rendered
    assert 'href="javascript:' not in html_rendered


def test_restricted_weasyprint_url_fetcher_blocks_external_and_arbitrary_local_files() -> None:
    """url_fetcher must refuse http/https/ftp/arbitrary local paths and permit only bundled assets."""
    for blocked in (
        "https://example.com/payload.css",
        "http://169.254.169.254/latest/meta-data/",
        "ftp://example.com/file",
        "data:text/css,body{color:red}",
        "file:///etc/passwd",
        (pathlib.Path(__file__).resolve()).as_uri(),
    ):
        with pytest.raises(ValueError):
            export_service._validate_local_pdf_resource_url(blocked)

    allowed_css = (export_service._REPORT_TEMPLATES_DIR / "report.css").resolve().as_uri()
    allowed_font = (export_service._ASSETS_FONTS_DIR / "FreeSerif.ttf").resolve().as_uri()
    assert export_service._validate_local_pdf_resource_url(allowed_css).name == "report.css"
    assert export_service._validate_local_pdf_resource_url(allowed_font).name == "FreeSerif.ttf"


# ── Fallback & Health Reporting ───────────────────────────────────────────────

def test_reportlab_fallback_triggers_when_weasyprint_unavailable(
    tmp_path: pathlib.Path,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """If WeasyPrint is missing or raises any error, _generate_pdf falls back cleanly to ReportLab."""
    out_file = tmp_path / "fallback_report.pdf"
    report = _make_report()

    prev_engine = export_service._LAST_PDF_ENGINE_USED
    prev_logged = export_service._FALLBACK_TRACEBACK_LOGGED
    prev_wp_mod = sys.modules.get("weasyprint")
    try:
        export_service._FALLBACK_TRACEBACK_LOGGED = False
        export_service._CACHED_WEASY_CSS = None
        export_service._CACHED_WEASY_URL_FETCHER = None
        with patch.dict(sys.modules, {"weasyprint": None}):
            assert export_service.get_active_pdf_engine() == "reportlab"
            with caplog.at_level(logging.WARNING):
                export_service._generate_pdf(report, str(out_file))

        assert out_file.exists()
        raw = out_file.read_bytes()
        assert raw.startswith(b"%PDF-")
        assert len(raw) > 1000
        assert export_service.get_last_pdf_engine_used() == "reportlab"
        assert any("falling back to ReportLab" in rec.message for rec in caplog.records)
    finally:
        export_service._LAST_PDF_ENGINE_USED = prev_engine
        export_service._FALLBACK_TRACEBACK_LOGGED = prev_logged
        export_service._CACHED_WEASY_CSS = None
        export_service._CACHED_WEASY_URL_FETCHER = None
        if prev_wp_mod is not None:
            sys.modules["weasyprint"] = prev_wp_mod


@pytest.mark.asyncio
async def test_health_version_exposes_active_pdf_engine(async_client: AsyncClient) -> None:
    """GET /health/version exposes active_pdf_engine and last_pdf_engine_used."""
    resp = await async_client.get("/health/version")
    assert resp.status_code == 200
    body = resp.json()
    assert body["active_pdf_engine"] in ("weasyprint", "reportlab")
    assert "last_pdf_engine_used" in body


def test_weasyprint_end_to_end_pdf_generation(tmp_path: pathlib.Path) -> None:
    """Verify full WeasyPrint + Jinja2 rendering produces valid, accessible, searchable PDF."""
    if not _weasyprint_runtime_ready():
        pytest.skip("WeasyPrint native Pango/Cairo libraries unavailable on this host")

    out_file = tmp_path / "weasy_report.pdf"
    report = _make_report(
        key_findings=json.dumps([
            "दिल्ली में दिवाली के पटाखों से PM2.5 खतरनाक स्तर पर पहुंच जाता है [SOURCE 1].",
            "Hospital emergency admissions increase alongside SO2 peaks [SOURCE 2].",
        ]),
        sources=json.dumps([
            {
                "source_label": "[SOURCE 1]",
                "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4220320/",
                "title": "Potential impact of fireworks on respiratory health",
            },
            {
                "source_label": "[SOURCE 2]",
                "url": "https://uphelp.org/dangers-of-structure-fire-smoke/",
                "title": "Checking your browser",
            },
        ]),
    )

    export_service._generate_pdf(report, str(out_file))
    assert export_service.get_last_pdf_engine_used() == "weasyprint"
    reader = PdfReader(str(out_file))
    assert len(reader.pages) >= 1
    meta = dict(reader.metadata or {})
    assert "WeasyPrint" in str(meta.get("/Producer", ""))
    assert "ARES Research Report" in str(meta.get("/Title", ""))
    extracted = "\n".join(page.extract_text() or "" for page in reader.pages)
    assert "PM2.5" in extracted
    assert "uphelp.org" in extracted
