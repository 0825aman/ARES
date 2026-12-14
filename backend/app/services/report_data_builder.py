"""Structured PDF report data normalization, deduplication, and citation remapping.

Transforms raw ResearchReport ORM fields into presentation-agnostic dataclasses
for safe autoescaped Jinja2 HTML/PDF rendering.
"""
from __future__ import annotations

import json
import logging
import re
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

logger = logging.getLogger(__name__)

# ── Constants & Patterns ───────────────────────────────────────────────────────

_TRACKING_QUERY_PREFIXES = ("utm_", "fbclid", "gclid", "mc_cid", "mc_eid", "ref", "yclid")
_DOI_RE = re.compile(r"\b(10\.\d{4,9}/[-._;()/:A-Za-z0-9]+)\b", re.IGNORECASE)
_PMC_ID_RE = re.compile(r"/articles/(PMC\d+)", re.IGNORECASE)
_LANGUAGE_DIRECTIVE_RE = re.compile(
    r"\s*\[Target Output Language:\s*([^\]]+)\]\s*$",
    re.IGNORECASE,
)

# Matches either bracketed groups like "[SOURCE 4, SOURCE 16]" / "[SOURCE 9, 10, 11]"
# or unbracketed occurrences like "SOURCE 4".
_CITATION_TOKEN_RE = re.compile(
    r"\[(\s*SOURCE\s+\d+(?:\s*[,;&]\s*(?:SOURCE\s+)?\d+)*\s*)\]|\bSOURCE\s+(\d+)\b",
    re.IGNORECASE,
)

_GENERIC_TITLES = {
    "checking your browser",
    "just a moment",
    "just a moment...",
    "attention required",
    "attention required!",
    "access denied",
    "forbidden",
    "403 forbidden",
    "404 not found",
    "page not found",
    "error",
    "captcha",
    "verify you are human",
    "please wait...",
    "redirecting...",
    "loading...",
    "link",
    "untitled",
    "home",
    "index",
    "document",
    "netmeds",
    "fireworks",
    "youtube",
    "facebook",
    "yahoo",
}

_SCHOLARLY_DOMAINS = (
    "pmc.ncbi.nlm.nih.gov",
    "ncbi.nlm.nih.gov",
    "pubmed.ncbi.nlm.nih.gov",
    "europepmc.org",
    "frontiersin.org",
    "journals.lww.com",
    "journals.plos.org",
    "plos.org",
    "nature.com",
    "sciencedirect.com",
    "link.springer.com",
    "springer.com",
    "onlinelibrary.wiley.com",
    "wiley.com",
    "thelancet.com",
    "bmj.com",
    "nejm.org",
    "jamanetwork.com",
    "arxiv.org",
    "doi.org",
    "academic.oup.com",
    "tandfonline.com",
    "sagepub.com",
    "mdpi.com",
    "envirobiotechjournals.com",
)

_GOV_HEALTH_DOMAINS = (
    "who.int",
    "cdc.gov",
    "nih.gov",
    "epa.gov",
    "lung.org",
    "asthmaandlung.org.uk",
    "unfccc.int",
    "un.org",
    "unep.org",
)

_NEWS_DOMAINS = (
    "bbc.com",
    "bbc.co.uk",
    "reuters.com",
    "apnews.com",
    "cnbc.com",
    "time.com",
    "news.yahoo.com",
    "sg.news.yahoo.com",
    "finance.yahoo.com",
    "hindustantimes.com",
    "thehindu.com",
    "indianexpress.com",
    "ndtv.com",
    "theguardian.com",
    "nytimes.com",
    "bloomberg.com",
    "iqair.com",
)

_SOCIAL_VIDEO_DOMAINS = (
    "youtube.com",
    "youtu.be",
    "facebook.com",
    "fb.com",
    "twitter.com",
    "x.com",
    "instagram.com",
    "linkedin.com",
    "reddit.com",
)

_ACRONYM_TOKENS = {
    "ai", "aqi", "pm", "pm2", "pm10", "pm25", "copd", "ncr", "who", "un",
    "unfccc", "uk", "us", "usa", "pdf", "eu", "covid", "sars", "co2", "no2",
    "so2", "rag", "llm", "ubi", "dnr", "comeap",
}


# ── Output Dataclasses ─────────────────────────────────────────────────────────

@dataclass(frozen=True)
class TextSegment:
    """Single inline fragment within prose or a finding card."""
    text: str
    citation_number: int | None = None
    href: str | None = None


@dataclass(frozen=True)
class ReportTable:
    """Structured comparative or numeric table extracted from report prose."""
    headers: list[str]
    rows: list[list[str]]
    numeric_columns: list[bool]


@dataclass(frozen=True)
class SectionBlock:
    """A section block: either segmented prose or a rendered table."""
    kind: str  # "paragraph" | "table"
    segments: list[TextSegment] = field(default_factory=list)
    table: ReportTable | None = None


@dataclass(frozen=True)
class ReportFinding:
    """Numbered key finding item with clickable inline citations."""
    number: int
    segments: list[TextSegment]


@dataclass(frozen=True)
class ReportSource:
    """Normalized and deduplicated reference entry."""
    number: int | None
    title: str
    domain: str
    url: str | None
    category_tag: str
    document_meta: str | None = None


@dataclass(frozen=True)
class ReportDocument:
    """Complete presentation-agnostic payload for HTML/PDF template rendering."""
    title: str
    short_title: str
    run_id: str
    short_run_id: str
    version_number: int
    generated_at_display: str
    generated_at_iso: str
    confidence_score_pct: str | None
    review_status: str | None
    target_language: str | None
    sources_reviewed_count: int
    cited_count: int
    executive_summary_blocks: list[SectionBlock]
    key_findings: list[ReportFinding]
    observations_blocks: list[SectionBlock]
    contradictions_blocks: list[SectionBlock]
    limitations_blocks: list[SectionBlock]
    cited_sources: list[ReportSource]
    additional_sources: list[ReportSource]
    dropped_invalid_citations: list[int] = field(default_factory=list)


# ── Internal Working Representation ───────────────────────────────────────────

@dataclass
class _RawSource:
    raw_idx: int
    source_type: str  # "web" | "document"
    url: str | None = None
    title: str | None = None
    excerpt: str | None = None
    doi: str | None = None
    filename: str | None = None
    page_number: int | None = None
    chunk_index: int | None = None


@dataclass
class _CanonicalSource:
    canonical_id: int
    source_type: str
    url: str | None
    title: str
    domain: str
    category_tag: str
    doi: str | None = None
    document_meta: str | None = None
    cited_number: int | None = None


# ── URL, DOI, Title & Formatting Helpers ───────────────────────────────────────

def sanitize_http_url(raw_url: Any) -> str | None:
    """Return URL only if scheme is strictly http or https; otherwise return None."""
    if not raw_url or not isinstance(raw_url, str):
        return None
    cleaned = raw_url.strip()
    if not cleaned:
        return None
    try:
        parsed = urlparse(cleaned)
    except Exception:
        return None
    if parsed.scheme.lower() not in ("http", "https"):
        return None
    if not parsed.netloc:
        return None
    return cleaned


def _extract_domain(url: str | None) -> str:
    if not url:
        return ""
    try:
        host = urlparse(url).netloc.lower().strip()
        if ":" in host:
            host = host.split(":", 1)[0]
        if host.startswith("www."):
            host = host[4:]
        return host
    except Exception:
        return ""


def _extract_doi(*texts: str | None) -> str | None:
    for text in texts:
        if not text:
            continue
        match = _DOI_RE.search(str(text))
        if match:
            doi = match.group(1).rstrip(".,;)]}>\"'")
            return doi.lower()
    return None


def _normalize_url_key(url: str | None) -> str | None:
    if not url:
        return None
    try:
        parsed = urlparse(url.strip())
    except Exception:
        return None
    host = parsed.netloc.lower()
    if host.startswith("www."):
        host = host[4:]

    # Canonicalize PMC URLs across ncbi.nlm.nih.gov/pmc and pmc.ncbi.nlm.nih.gov
    if "ncbi.nlm.nih.gov" in host:
        pmc_match = _PMC_ID_RE.search(parsed.path)
        if pmc_match:
            return f"pmc:{pmc_match.group(1).lower()}"

    # Canonicalize doi.org links directly as DOI keys
    if host in ("doi.org", "dx.doi.org"):
        doi = _extract_doi(parsed.path)
        if doi:
            return f"doi:{doi}"

    path = re.sub(r"/+$", "", parsed.path) or "/"
    filtered_q = [
        (k, v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=False)
        if not any(k.lower().startswith(pref) for pref in _TRACKING_QUERY_PREFIXES)
    ]
    query_str = urlencode(sorted(filtered_q))
    return urlunparse(("https", host, path, "", query_str, ""))


def _is_scholarly_domain(domain: str) -> bool:
    if not domain:
        return False
    return any(domain == d or domain.endswith("." + d) for d in _SCHOLARLY_DOMAINS)


def _normalize_title_for_dedup(title: str | None) -> str:
    if not title:
        return ""
    clean = re.sub(r"[^a-z0-9\s]", " ", title.lower())
    clean = re.sub(r"\s+", " ", clean).strip()
    return clean


def _title_from_url(url: str, domain: str) -> str:
    try:
        parsed = urlparse(url)
        segments = [seg for seg in parsed.path.split("/") if seg]
    except Exception:
        segments = []

    chosen_slug = ""
    for seg in reversed(segments):
        candidate = re.sub(r"\.(?:html?|php|aspx?|jsp|pdf)$", "", seg, flags=re.IGNORECASE)
        candidate = re.sub(r"-[0-9]{6,}$", "", candidate)
        candidate = re.sub(r"^[0-9a-f]{8,}$", "", candidate, flags=re.IGNORECASE)
        if len(candidate) >= 4 and not re.fullmatch(r"[\d._-]+", candidate):
            chosen_slug = candidate
            break

    if not chosen_slug:
        return domain or "External source"

    words = [w for w in re.split(r"[-_+%]+", chosen_slug) if w and not (len(w) == 2 and re.fullmatch(r"[0-9a-f]{2}", w))]
    # Filter URL-encoded leftover numbers like 20
    words = [re.sub(r"^20(?=[A-Za-z])", "", w) for w in words]
    words = [w for w in words if w]
    if not words:
        return domain or "External source"

    formatted_words = []
    small_words = {"of", "on", "in", "at", "for", "and", "or", "the", "a", "an", "to", "with", "by", "from", "vs"}
    for idx, word in enumerate(words):
        low = word.lower()
        if low in _ACRONYM_TOKENS:
            formatted_words.append(low.upper())
        elif idx > 0 and low in small_words:
            formatted_words.append(low)
        else:
            formatted_words.append(word.capitalize())

    readable = " ".join(formatted_words)
    if len(readable) > 110:
        readable = readable[:107].rsplit(" ", 1)[0].rstrip() + "..."
    return f"{domain} \u2013 {readable}" if domain else readable


def _is_generic_or_bad_title(title: str | None, url: str | None, domain: str) -> bool:
    if not title:
        return True
    first_line = title.strip().splitlines()[0].strip()
    if not first_line:
        return True
    low = first_line.lower().strip(" .:-_|")
    if low in _GENERIC_TITLES:
        return True
    if url and (first_line == url.strip() or low == _normalize_url_key(url)):
        return True
    if low.startswith(("http://", "https://")):
        return True
    if domain and low in (domain, f"www.{domain}", domain.split(".")[0]):
        return True
    if low.startswith(("checking your browser", "just a moment", "attention required", "access denied")):
        return True
    # Detect single generic noun without meaningful context when URL has path
    if " " not in low and len(low) <= 18 and url and len(urlparse(url).path.strip("/")) > 4:
        return True
    return False


def _clean_readable_title(raw_title: str | None, url: str | None, domain: str) -> str:
    if _is_generic_or_bad_title(raw_title, url, domain):
        return _title_from_url(url, domain) if url else (domain or "Reference")

    assert raw_title is not None
    # Collapse whitespace/social newlines into the leading informative sentence/line
    lines = [line.strip() for line in raw_title.splitlines() if line.strip()]
    first = lines[0] if lines else raw_title.strip()
    # Strip trailing hashtag blocks if social media snippet
    first = re.sub(r"\s+#\w+.*$", "", first).strip()
    # Remove redundant site-prefix boilerplate like "[PDF] "
    first = re.sub(r"^\[PDF\]\s*", "", first, flags=re.IGNORECASE).strip()

    if _is_generic_or_bad_title(first, url, domain):
        return _title_from_url(url, domain) if url else (domain or "Reference")

    if len(first) > 140:
        first = first[:137].rsplit(" ", 1)[0].rstrip(" ,;:") + "..."
    return first


def _classify_source_domain(domain: str, url: str | None, source_type: str) -> str:
    if source_type == "document":
        return "Document"
    d = domain.lower()
    if _is_scholarly_domain(d):
        return "Peer-reviewed"
    if (
        d.endswith(".gov")
        or ".gov." in d
        or d.endswith(".nic.in")
        or d.endswith(".edu")
        or ".ac." in d
        or any(d == g or d.endswith("." + g) for g in _GOV_HEALTH_DOMAINS)
    ):
        return "Gov / Health org"
    if any(d == n or d.endswith("." + n) for n in _NEWS_DOMAINS):
        return "News"
    if any(d == s or d.endswith("." + s) for s in _SOCIAL_VIDEO_DOMAINS):
        return "Video / Social"
    if url and urlparse(url).path.lower().endswith(".pdf"):
        return "PDF report"
    return "Web"


def _source_authority_score(src: _RawSource, domain: str) -> int:
    """Prefer authoritative URLs (DOI / PMC / peer-reviewed) when merging duplicates."""
    score = 0
    if src.doi:
        score += 3
    if "pmc.ncbi.nlm.nih.gov" in domain or "ncbi.nlm.nih.gov" in domain:
        score += 4
    elif _is_scholarly_domain(domain):
        score += 3
    if src.title and not _is_generic_or_bad_title(src.title, src.url, domain):
        score += 2
    return score


def _parse_json_list(raw: Any) -> list[Any]:
    if not raw:
        return []
    if isinstance(raw, list):
        return raw
    if isinstance(raw, str):
        try:
            data = json.loads(raw)
            return data if isinstance(data, list) else []
        except Exception:
            return []
    return []


# ── Source Registry & Deduplication ───────────────────────────────────────────

def _collect_and_deduplicate_sources(
    sources_raw: Any,
    evidence_raw: Any,
) -> tuple[dict[int, int], list[_CanonicalSource]]:
    """Parse raw sources/evidence and deduplicate by DOI, canonical URL, or scholarly title."""
    raw_by_idx: dict[int, _RawSource] = {}

    def ingest_items(raw_list: Any, is_evidence: bool) -> None:
        for i, item in enumerate(_parse_json_list(raw_list), 1):
            if isinstance(item, dict):
                label = str(item.get("source_label") or "")
                m = re.search(r"\d+", label)
                raw_idx = int(m.group(0)) if m else i
                url = sanitize_http_url(item.get("url"))
                title = item.get("title") if isinstance(item.get("title"), str) else None
                excerpt = item.get("excerpt") if isinstance(item.get("excerpt"), str) else None
                filename = item.get("filename") if isinstance(item.get("filename"), str) else None
                stype = str(item.get("source_type") or item.get("type") or ("document" if filename and not url else "web"))
                doi = _extract_doi(url, excerpt, title)
                existing = raw_by_idx.get(raw_idx)
                if existing is None:
                    raw_by_idx[raw_idx] = _RawSource(
                        raw_idx=raw_idx,
                        source_type=stype,
                        url=url,
                        title=title,
                        excerpt=excerpt,
                        doi=doi,
                        filename=filename,
                        page_number=item.get("page_number"),
                        chunk_index=item.get("chunk_index"),
                    )
                else:
                    if not existing.url and url:
                        existing.url = url
                    if (not existing.title or is_evidence is False) and title:
                        if not existing.title or _is_generic_or_bad_title(existing.title, existing.url, _extract_domain(existing.url)):
                            existing.title = title
                    if not existing.excerpt and excerpt:
                        existing.excerpt = excerpt
                    if not existing.doi and doi:
                        existing.doi = doi
            elif isinstance(item, str):
                url = sanitize_http_url(item)
                if raw_idx := i:
                    if raw_idx not in raw_by_idx:
                        raw_by_idx[raw_idx] = _RawSource(
                            raw_idx=raw_idx,
                            source_type="web" if url else "text",
                            url=url,
                            title=None if url else item.strip(),
                            doi=_extract_doi(item),
                        )

    ingest_items(sources_raw, is_evidence=False)
    ingest_items(evidence_raw, is_evidence=True)

    canonical_list: list[_CanonicalSource] = []
    raw_to_canonical: dict[int, int] = {}

    doi_index: dict[str, int] = {}
    url_index: dict[str, int] = {}
    scholarly_title_index: dict[str, int] = {}
    doc_index: dict[tuple[str, int | None, int | None], int] = {}

    for raw_idx in sorted(raw_by_idx.keys()):
        raw = raw_by_idx[raw_idx]
        domain = _extract_domain(raw.url)
        doi = raw.doi or _extract_doi(raw.url, raw.excerpt, raw.title)
        url_key = _normalize_url_key(raw.url)
        clean_title = _clean_readable_title(raw.title, raw.url, domain)
        norm_title = _normalize_title_for_dedup(raw.title)
        is_scholarly = _is_scholarly_domain(domain)

        matched_cid: int | None = None
        if doi and doi in doi_index:
            matched_cid = doi_index[doi]
        elif url_key and url_key in url_index:
            matched_cid = url_index[url_key]
        elif (
            is_scholarly
            and len(norm_title) >= 24
            and norm_title not in _GENERIC_TITLES
            and norm_title in scholarly_title_index
        ):
            matched_cid = scholarly_title_index[norm_title]
        elif raw.source_type == "document" and raw.filename:
            dkey = (raw.filename.strip().lower(), raw.page_number, raw.chunk_index)
            if dkey in doc_index:
                matched_cid = doc_index[dkey]

        if matched_cid is not None:
            raw_to_canonical[raw_idx] = matched_cid
            canon = canonical_list[matched_cid]
            # Upgrade URL/title/tag if the new duplicate is cleaner or more authoritative
            canon_score = (4 if canon.doi else 0) + (3 if _is_scholarly_domain(canon.domain) else 0)
            new_score = _source_authority_score(raw, domain)
            if new_score > canon_score and raw.url:
                canon.url = raw.url
                canon.domain = domain
                canon.category_tag = _classify_source_domain(domain, raw.url, raw.source_type)
            if doi and not canon.doi:
                canon.doi = doi
                doi_index[doi] = matched_cid
            if url_key and url_key not in url_index:
                url_index[url_key] = matched_cid
            if _is_generic_or_bad_title(canon.title, canon.url, canon.domain) and not _is_generic_or_bad_title(raw.title, raw.url, domain):
                canon.title = clean_title
            continue

        cid = len(canonical_list)
        doc_meta = None
        if raw.source_type == "document" and raw.filename:
            parts = []
            if raw.page_number is not None:
                parts.append(f"p. {raw.page_number}")
            elif raw.chunk_index is not None:
                parts.append(f"section {raw.chunk_index + 1}")
            doc_meta = ", ".join(parts) if parts else None
            if not raw.title:
                clean_title = raw.filename

        canon = _CanonicalSource(
            canonical_id=cid,
            source_type=raw.source_type,
            url=raw.url,
            title=clean_title,
            domain=domain or (raw.filename or "local-document"),
            category_tag=_classify_source_domain(domain, raw.url, raw.source_type),
            doi=doi,
            document_meta=doc_meta,
        )
        canonical_list.append(canon)
        raw_to_canonical[raw_idx] = cid

        if doi:
            doi_index[doi] = cid
        if url_key:
            url_index[url_key] = cid
        if is_scholarly and len(norm_title) >= 24 and norm_title not in _GENERIC_TITLES:
            scholarly_title_index[norm_title] = cid
        if raw.source_type == "document" and raw.filename:
            doc_index[(raw.filename.strip().lower(), raw.page_number, raw.chunk_index)] = cid

    return raw_to_canonical, canonical_list


# ── Inline Citation Parsing, Table Extraction & Section Splitting ─────────────

def _parse_text_with_citations(
    text: str | None,
    raw_to_canonical: dict[int, int],
    canonical_list: list[_CanonicalSource],
    cited_order: list[int],
    dropped_invalid: list[int],
) -> list[TextSegment]:
    """Convert raw text with [SOURCE N] citations into safe TextSegments and remap numbers."""
    if not text:
        return []
    raw_str = str(text)
    segments: list[TextSegment] = []
    cursor = 0

    for match in _CITATION_TOKEN_RE.finditer(raw_str):
        start, end = match.span()
        group_inner = match.group(1)
        single_num = match.group(2)

        raw_nums: list[int] = []
        if group_inner:
            raw_nums = [int(n) for n in re.findall(r"\d+", group_inner)]
        elif single_num:
            raw_nums = [int(single_num)]

        remapped_nums: list[int] = []
        seen_in_group: set[int] = set()
        for rnum in raw_nums:
            cid = raw_to_canonical.get(rnum)
            if cid is None:
                if rnum not in dropped_invalid:
                    dropped_invalid.append(rnum)
                continue
            canon = canonical_list[cid]
            if canon.cited_number is None:
                canon.cited_number = len(cited_order) + 1
                cited_order.append(cid)
            if canon.cited_number not in seen_in_group:
                seen_in_group.add(canon.cited_number)
                remapped_nums.append(canon.cited_number)

        before = raw_str[cursor:start]
        # Clean stray space right before punctuation when an entire invalid citation disappears
        if not remapped_nums and before.endswith(" ") and end < len(raw_str) and raw_str[end] in ".,;:!?)":
            before = before[:-1]
        if before:
            segments.append(TextSegment(text=before))

        for pill_num in remapped_nums:
            segments.append(
                TextSegment(
                    text=str(pill_num),
                    citation_number=pill_num,
                    href=f"#ref-{pill_num}",
                )
            )
        cursor = end

    tail = raw_str[cursor:]
    if tail:
        segments.append(TextSegment(text=tail))

    return _merge_adjacent_text_segments(segments)


def _merge_adjacent_text_segments(segments: list[TextSegment]) -> list[TextSegment]:
    merged: list[TextSegment] = []
    for seg in segments:
        if (
            merged
            and merged[-1].citation_number is None
            and seg.citation_number is None
        ):
            merged[-1] = TextSegment(text=merged[-1].text + seg.text)
            continue

        # Collapse adjacent duplicate citation pills produced when separate
        # brackets like "[SOURCE 4] [SOURCE 5]" deduplicate to the same [n].
        if seg.citation_number is not None and merged:
            if merged[-1].citation_number == seg.citation_number:
                continue
            if (
                len(merged) >= 2
                and merged[-1].citation_number is None
                and re.fullmatch(r"[\s,;]*", merged[-1].text)
                and merged[-2].citation_number == seg.citation_number
            ):
                merged.pop()
                continue

        merged.append(seg)
    return merged


def _is_numeric_cell(cell: str) -> bool:
    stripped = cell.strip()
    if not stripped:
        return False
    return bool(re.fullmatch(r"[-+$€£₹]?\s*\d[\d,.]*(?:\.\d+)?\s*(?:%|ppm|µg/m3|ug/m3|s|ms|x|k|m|b)?", stripped, re.IGNORECASE))


def _parse_markdown_table(lines: list[str]) -> ReportTable | None:
    if len(lines) < 3:
        return None
    sep = lines[1].strip()
    if not re.fullmatch(r"\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{0,}:?\s*\|?", sep):
        return None

    def split_row(line: str) -> list[str]:
        s = line.strip()
        if s.startswith("|"):
            s = s[1:]
        if s.endswith("|"):
            s = s[:-1]
        return [c.strip() for c in s.split("|")]

    headers = split_row(lines[0])
    if not headers:
        return None
    rows = []
    for line in lines[2:]:
        cells = split_row(line)
        if len(cells) < len(headers):
            cells += [""] * (len(headers) - len(cells))
        elif len(cells) > len(headers):
            cells = cells[: len(headers)]
        rows.append(cells)

    numeric_cols = [
        bool(rows) and all(_is_numeric_cell(r[col_idx]) for r in rows if r[col_idx].strip())
        for col_idx in range(len(headers))
    ]
    return ReportTable(headers=headers, rows=rows, numeric_columns=numeric_cols)


def _split_long_paragraph(para: str, max_chars: int = 460) -> list[str]:
    if len(para) <= max_chars:
        return [para]
    # Split only at sentence boundaries where the preceding token is not an abbreviation/cite
    sentences = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", para)
    if len(sentences) <= 2:
        return [para]
    chunks: list[str] = []
    buf: list[str] = []
    buf_len = 0
    for sent in sentences:
        if buf and buf_len + len(sent) > max_chars:
            chunks.append(" ".join(buf))
            buf = [sent]
            buf_len = len(sent)
        else:
            buf.append(sent)
            buf_len += len(sent) + 1
    if buf:
        chunks.append(" ".join(buf))
    return chunks


def _build_section_blocks(
    raw_text: str | None,
    raw_to_canonical: dict[int, int],
    canonical_list: list[_CanonicalSource],
    cited_order: list[int],
    dropped_invalid: list[int],
) -> list[SectionBlock]:
    if not raw_text or not str(raw_text).strip():
        return []

    lines = str(raw_text).replace("\r\n", "\n").splitlines()
    blocks: list[SectionBlock] = []
    para_lines: list[str] = []
    idx = 0

    def flush_paragraph_buffer() -> None:
        nonlocal para_lines
        text = " ".join(part.strip() for part in para_lines if part.strip()).strip()
        para_lines = []
        if not text:
            return
        for chunk in _split_long_paragraph(text):
            segs = _parse_text_with_citations(
                chunk, raw_to_canonical, canonical_list, cited_order, dropped_invalid
            )
            if segs:
                blocks.append(SectionBlock(kind="paragraph", segments=segs))

    while idx < len(lines):
        line = lines[idx]
        stripped = line.strip()

        # Check for markdown pipe table start
        if (
            "|" in stripped
            and idx + 2 < len(lines)
            and re.fullmatch(r"\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{0,}:?\s*\|?", lines[idx + 1].strip())
        ):
            flush_paragraph_buffer()
            table_lines = [lines[idx], lines[idx + 1]]
            idx += 2
            while idx < len(lines) and "|" in lines[idx]:
                table_lines.append(lines[idx])
                idx += 1
            parsed_table = _parse_markdown_table(table_lines)
            if parsed_table:
                blocks.append(SectionBlock(kind="table", table=parsed_table))
            continue

        if not stripped:
            flush_paragraph_buffer()
        else:
            para_lines.append(stripped)
        idx += 1

    flush_paragraph_buffer()
    return blocks


def _extract_title_and_language(research_question: str) -> tuple[str, str | None]:
    raw = str(research_question or "").strip()
    lang: str | None = None
    m = _LANGUAGE_DIRECTIVE_RE.search(raw)
    if m:
        lang = m.group(1).strip()
        raw = raw[: m.start()].strip()
    return raw or "Untitled Research Report", lang


def _shorten_title(title: str, max_len: int = 62) -> str:
    clean = re.sub(r"\s+", " ", title).strip()
    if len(clean) <= max_len:
        return clean
    return clean[: max_len - 3].rsplit(" ", 1)[0].rstrip(" ,;:") + "..."


def _format_generated_at(generated_at: Any) -> tuple[str, str]:
    if isinstance(generated_at, datetime):
        dt = generated_at
    elif isinstance(generated_at, str) and generated_at.strip():
        try:
            dt = datetime.fromisoformat(generated_at.replace("Z", "+00:00"))
        except Exception:
            return generated_at.strip()[:10], generated_at.strip()
    else:
        dt = datetime.now(timezone.utc)

    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.strftime("%b %d, %Y"), dt.isoformat()


# ── Public Builder Entry Point ─────────────────────────────────────────────────

def build_report_document(report: Any) -> ReportDocument:
    """Build a presentation-agnostic ReportDocument from a ResearchReport model."""
    title, target_language = _extract_title_and_language(
        getattr(report, "research_question", "")
    )
    short_title = _shorten_title(title)

    run_id = str(getattr(report, "run_id", "") or "")
    short_run_id = run_id[:8] if run_id else "unknown"
    version_number = int(getattr(report, "version_number", 1) or 1)
    generated_display, generated_iso = _format_generated_at(
        getattr(report, "generated_at", None)
    )

    conf = getattr(report, "confidence_score", None)
    conf_pct = f"{conf:.0%}" if isinstance(conf, (int, float)) else None
    review_status = getattr(report, "review_status", None)

    sources_raw = getattr(report, "sources", None)
    evidence_raw = getattr(report, "evidence_used", None)
    raw_to_canonical, canonical_list = _collect_and_deduplicate_sources(
        sources_raw, evidence_raw
    )

    cited_order: list[int] = []
    dropped_invalid: list[int] = []

    exec_blocks = _build_section_blocks(
        getattr(report, "executive_summary", None),
        raw_to_canonical,
        canonical_list,
        cited_order,
        dropped_invalid,
    )

    raw_findings_val = getattr(report, "key_findings", None)
    findings_list: list[ReportFinding] = []
    parsed_findings = _parse_json_list(raw_findings_val)
    if parsed_findings:
        for idx, item in enumerate(parsed_findings, 1):
            segs = _parse_text_with_citations(
                str(item), raw_to_canonical, canonical_list, cited_order, dropped_invalid
            )
            if segs:
                findings_list.append(ReportFinding(number=idx, segments=segs))
    elif isinstance(raw_findings_val, str) and raw_findings_val.strip():
        segs = _parse_text_with_citations(
            raw_findings_val, raw_to_canonical, canonical_list, cited_order, dropped_invalid
        )
        if segs:
            findings_list.append(ReportFinding(number=1, segments=segs))

    obs_blocks = _build_section_blocks(
        getattr(report, "observations", None),
        raw_to_canonical,
        canonical_list,
        cited_order,
        dropped_invalid,
    )
    contra_blocks = _build_section_blocks(
        getattr(report, "contradictions", None),
        raw_to_canonical,
        canonical_list,
        cited_order,
        dropped_invalid,
    )
    lim_blocks = _build_section_blocks(
        getattr(report, "limitations", None),
        raw_to_canonical,
        canonical_list,
        cited_order,
        dropped_invalid,
    )

    if dropped_invalid:
        logger.warning(
            "report_data_builder: dropped out-of-range citation index(es) %s for run %s",
            sorted(set(dropped_invalid)),
            run_id,
        )

    cited_sources: list[ReportSource] = []
    for cid in cited_order:
        canon = canonical_list[cid]
        cited_sources.append(
            ReportSource(
                number=canon.cited_number,
                title=canon.title,
                domain=canon.domain,
                url=canon.url,
                category_tag=canon.category_tag,
                document_meta=canon.document_meta,
            )
        )

    cited_set = set(cited_order)
    additional_sources: list[ReportSource] = []
    for canon in canonical_list:
        if canon.canonical_id not in cited_set:
            additional_sources.append(
                ReportSource(
                    number=None,
                    title=canon.title,
                    domain=canon.domain,
                    url=canon.url,
                    category_tag=canon.category_tag,
                    document_meta=canon.document_meta,
                )
            )

    return ReportDocument(
        title=title,
        short_title=short_title,
        run_id=run_id,
        short_run_id=short_run_id,
        version_number=version_number,
        generated_at_display=generated_display,
        generated_at_iso=generated_iso,
        confidence_score_pct=conf_pct,
        review_status=review_status,
        target_language=target_language,
        sources_reviewed_count=len(canonical_list),
        cited_count=len(cited_sources),
        executive_summary_blocks=exec_blocks,
        key_findings=findings_list,
        observations_blocks=obs_blocks,
        contradictions_blocks=contra_blocks,
        limitations_blocks=lim_blocks,
        cited_sources=cited_sources,
        additional_sources=additional_sources,
        dropped_invalid_citations=dropped_invalid,
    )
