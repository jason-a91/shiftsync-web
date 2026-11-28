"""Toxicologist: which genes do microplastics / plastic-associated chemicals touch (CTD)."""
from collections import defaultdict

import pandas as pd

NAME = "Toxicologist"
ROLE = "Maps microplastic particles and plastic additives/monomers to genes using curated CTD chemical-gene interactions."
URL = "https://ctdbase.org/reports/CTD_chem_gene_ixns.tsv.gz"
COLS = ["chem", "chem_id", "gene", "organism_id", "actions", "pmids"]
IMPEDE = {"decreases^expression", "decreases^activity"}
ENHANCE = {"increases^expression", "increases^activity"}


def _direction(actions: str) -> str:
    toks = set(str(actions).split("|"))
    dec, inc = bool(toks & IMPEDE), bool(toks & ENHANCE)
    return "decrease" if dec and not inc else "increase" if inc and not dec else "mixed" if dec and inc else "other"


def run(study):
    cfg = study.config["exposures"]
    orgs = set(study.config.get("organisms", [9606, 10090, 10116]))
    panels = {k: v for k, v in cfg.items()}
    wanted = {c.lower(): (p, c) for p, chems in panels.items() for c in chems}
    path = study.fetch("ctd_chem_gene_ixns", URL, "CTD_chem_gene_ixns.tsv.gz")

    gene_sets: dict[str, set] = defaultdict(set)
    kept = []
    for ch in pd.read_csv(path, sep="\t", comment="#", header=None, usecols=[0, 1, 3, 7, 9, 10], names=COLS,
                          chunksize=500_000, dtype=str):
        ch = ch[ch["organism_id"].isin({str(o) for o in orgs})].dropna(subset=["gene"])
        ch["gene"] = ch["gene"].str.upper()
        for chem, genes in ch.groupby("chem")["gene"].unique().items():
            gene_sets[chem].update(genes)
        hit = ch[ch["chem"].str.lower().isin(wanted)]
        if len(hit):
            kept.append(hit)
    long = pd.concat(kept, ignore_index=True)
    long["panel"] = long["chem"].str.lower().map(lambda c: wanted[c][0])
    long["direction"] = long["actions"].map(_direction)
    long["human"] = long["organism_id"] == "9606"

    resolved = set(long["chem"].str.lower())
    missing = [c for c in wanted if c not in resolved]
    if missing:
        study.note(f"WARNING: exposure terms with no CTD gene interactions: {missing}")
    study.state["chem_gene_sets"] = {k: frozenset(v) for k, v in gene_sets.items()}
    study.state["exposure_long"] = long
    study.note(f"CTD: {len(gene_sets)} chemicals with gene data; panel interaction rows={len(long)}; "
               f"panels={ {p: int(long[long.panel == p].chem.nunique()) for p in panels} } chemicals resolved")
