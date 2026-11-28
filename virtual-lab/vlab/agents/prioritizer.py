"""Prioritizer: transparent rule-based ranking of autism genes by exposure + prenatal evidence."""
from collections import Counter

import numpy as np
import pandas as pd

NAME = "Prioritizer"
ROLE = "Integrates genetic, developmental and exposure evidence into ranked, rule-based candidate tiers."
SCORE_W = {1.0: 3.0, 2.0: 2.0, 3.0: 1.0}


def _pmids(s: pd.Series) -> int:
    ids = set()
    for v in s.dropna():
        ids.update(v.split("|"))
    return len(ids)


def run(study):
    asd, dev = study.state["asd"], study.state["dev"]
    long, sets = study.state["exposure_long"], study.state["chem_gene_sets"]
    universe = study.state["universes"]["all_brain_genes"]
    long = long[long["gene"].isin(asd.index) & long["gene"].isin(universe)]

    promisc = Counter(g for s in sets.values() for g in s)
    counts = np.array(sorted(promisc.values()))

    out = []
    for gene, gdf in long.groupby("gene"):
        a = asd.loc[gene]
        d = dev.loc[gene] if gene in dev.index else None
        direct = gdf[gdf.panel == "direct_particles"]
        addv = gdf[gdf.panel == "additives_monomers"]
        sc = a.sfari_score
        out.append(dict(
            gene=gene, sfari_score=sc, syndromic=int(a.syndromic),
            prenatal_expressed=bool(d.prenatal_expressed) if d is not None else False,
            prenatal_log2fc_vs_postnatal=float(d.prenatal_log2fc) if d is not None else np.nan,
            peak_stage=d.peak_stage if d is not None else "",
            n_direct_chems=direct.chem.nunique(), n_additive_chems=addv.chem.nunique(),
            n_decrease_rows=int((gdf.direction == "decrease").sum()),
            n_increase_rows=int((gdf.direction == "increase").sum()),
            human_evidence=bool(gdf.human.any()), n_pmids=_pmids(gdf.pmids),
            n_all_ctd_chemicals=promisc[gene],
            promiscuity_pct=float(np.searchsorted(counts, promisc[gene]) / len(counts) * 100),
            chemicals="; ".join(sorted(gdf.chem.unique())[:12]),
        ))
    df = pd.DataFrame(out)
    df["priority_score"] = (
        df.sfari_score.map(SCORE_W).fillna(0.5) + 0.5 * df.syndromic
        + 1.0 * df.prenatal_expressed + 0.5 * (df.prenatal_log2fc_vs_postnatal > 0.5)
        + 1.0 * (df.n_direct_chems > 0) + 0.25 * df.n_additive_chems.clip(upper=6)
        + 0.5 * (df.n_decrease_rows > 0) + 0.5 * df.human_evidence)

    df["nonspecific_flag"] = df.promiscuity_pct >= 90  # hit by most chemicals: likely generic stress/response gene
    strong = df.sfari_score <= 2
    pre = df.prenatal_expressed
    n_chem = df.n_direct_chems + df.n_additive_chems
    direct = df.n_direct_chems > 0
    df["tier"] = "C"  # additive/monomer evidence only
    df.loc[strong & pre & direct, "tier"] = "B"
    df.loc[strong & pre & direct & (df.n_decrease_rows > 0) & (n_chem >= 3) & ~df.nonspecific_flag, "tier"] = "A"
    df = df.sort_values(["tier", "priority_score"], ascending=[True, False]).reset_index(drop=True)
    study.save_table(df, "prioritized_genes")
    study.state["priority"] = df
    study.note(f"Prioritized {len(df)} SFARI genes with exposure evidence: "
               f"tier A={int((df.tier == 'A').sum())}, B={int((df.tier == 'B').sum())}, C={int((df.tier == 'C').sum())}; "
               f"{int(((df.tier != 'C') & df.nonspecific_flag).sum())} of A/B flagged as chemically promiscuous")
