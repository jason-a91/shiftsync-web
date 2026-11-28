"""Librarian: checks what the published literature already says (PubMed E-utilities)."""
import os
import re
import time

from ..core import http

NAME = "Librarian"
ROLE = "Counts and lists published studies on microplastics + neurodevelopment, and per-gene co-mentions."
EUTILS = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
KEY = os.environ.get("NCBI_API_KEY")
PAUSE = 0.12 if KEY else 0.4  # NCBI limit: 3 req/s without key, 10/s with


def _get(path, **params):
    params.update(retmode="json", tool="vlab")
    if KEY:
        params["api_key"] = KEY
    time.sleep(PAUSE)
    return http("GET", f"{EUTILS}/{path}", params=params).json()


def run(study):
    cfg = study.config["literature"]
    lit = {"direct": [], "direct_count": None, "autism_count": None, "gene_counts": {}}
    try:
        s = _get("esearch.fcgi", db="pubmed", term=cfg["direct_query"], retmax=25, sort="date")["esearchresult"]
        lit["direct_count"] = int(s["count"])
        if s["idlist"]:
            summ = _get("esummary.fcgi", db="pubmed", id=",".join(s["idlist"]))["result"]
            for pid in s["idlist"]:
                d = summ.get(pid, {})
                lit["direct"].append({"pmid": pid, "title": d.get("title", "").rstrip("."),
                                      "journal": d.get("source", ""), "date": d.get("pubdate", "")})
        a = _get("esearch.fcgi", db="pubmed", term=cfg["autism_query"], retmax=0)["esearchresult"]
        lit["autism_count"] = int(a["count"])
        study.note(f"PubMed: {lit['direct_count']} records match the direct microplastic x neurodevelopment query; {lit['autism_count']} mention autism")
    except Exception as e:  # noqa: BLE001
        study.note(f"WARNING: PubMed direct search failed: {e}")

    pr = study.state["priority"]
    top = pr[pr.tier.isin(["A", "B"])].sort_values("priority_score", ascending=False).head(cfg["max_gene_queries"])
    tail = ('AND (autis*[tiab] OR neurodevelopment*[tiab]) AND (bisphenol*[tiab] OR phthalate*[tiab] OR '
            'microplastic*[tiab] OR nanoplastic*[tiab] OR polystyrene[tiab] OR styrene[tiab])')
    for g in top.gene:
        if not re.fullmatch(r"[A-Z0-9\-]+", g):
            continue
        try:
            s = _get("esearch.fcgi", db="pubmed", term=f"{g}[tiab] {tail}", retmax=3)["esearchresult"]
            lit["gene_counts"][g] = (int(s["count"]), s["idlist"])
        except Exception as e:  # noqa: BLE001
            study.note(f"WARNING: PubMed query for {g} failed: {e}")
    pr["lit_cooccurrence_count"] = pr.gene.map(lambda g: lit["gene_counts"].get(g, (None, []))[0])
    pr["lit_example_pmids"] = pr.gene.map(lambda g: ",".join(lit["gene_counts"].get(g, (0, []))[1]))
    study.save_table(pr, "prioritized_genes")
    study.state["lit"] = lit
    novel = sum(1 for c, _ in lit["gene_counts"].values() if c == 0)
    study.note(f"PubMed gene co-mention checks: {len(lit['gene_counts'])} genes queried, {novel} with zero co-mentions (unexplored)")
