"""Statistician: is the overlap between exposure genes and autism genes more than study bias predicts?

CTD is heavily biased toward well-studied genes, and autism genes are well studied. A plain
hypergeometric test therefore over-states enrichment. The primary p-value here is empirical:
each exposure chemical is replaced by a random CTD chemical with a similar number of annotated
genes, and the autism-gene fraction of the resulting gene union is recomputed (null_draws times).
"""
import numpy as np
import pandas as pd

from ..stats import bh_fdr, empirical_p, hypergeom_enrichment

NAME = "Statistician"
ROLE = "Tests gene-set overlap against size-matched random-chemical nulls (study-bias aware) with FDR control."
WINDOW = 25  # candidate null chemicals = 25 nearest chemicals by gene-set size on each side


def _tier_genes(asd: pd.DataFrame, max_score: int) -> set:
    return set(asd.index) if max_score >= 3 else set(asd.index[asd.sfari_score <= max_score])


class _Universe:
    def __init__(self, genes, chem_sets, min_genes):
        self.genes = sorted(genes)
        self.idx = {g: i for i, g in enumerate(self.genes)}
        self.chem = {c: np.fromiter((self.idx[g] for g in s if g in self.idx), dtype=np.int64)
                     for c, s in chem_sets.items()}
        pool = sorted(((len(a), c) for c, a in self.chem.items() if len(a) >= min_genes))
        self.pool_sizes = np.array([s for s, _ in pool])
        self.pool_names = np.array([c for _, c in pool], dtype=object)

    def candidates(self, chem, exclude):
        pos = int(np.searchsorted(self.pool_sizes, len(self.chem[chem])))
        win = self.pool_names[max(0, pos - WINDOW): pos + WINDOW]
        return np.array([c for c in win if c not in exclude and c != chem], dtype=object)

    def mask(self, genes):
        m = np.zeros(len(self.genes), dtype=bool)
        m[[self.idx[g] for g in genes if g in self.idx]] = True
        return m

    def union(self, chems):
        return np.unique(np.concatenate([self.chem[c] for c in chems]))


def _test(uni, asd_mask, chems, exclude, B, rng, label):
    union = uni.union(chems)
    n, hits = len(union), int(asd_mask[union].sum())
    base = asd_mask.sum() / len(uni.genes)
    cands = [uni.candidates(c, exclude) for c in chems]
    null = np.empty(B)
    for b in range(B):
        u = uni.union([rng.choice(c) for c in cands])
        null[b] = asd_mask[u].mean()
    frac = hits / n if n else 0.0
    return dict(label=label, panel_genes=n, asd_hits=hits, obs_fraction=frac, baseline_fraction=base,
                fold_vs_baseline=frac / base if base else np.nan,
                null_mean=null.mean(), fold_vs_null=frac / null.mean() if null.mean() else np.nan,
                hypergeom_p=hypergeom_enrichment(hits, n, int(asd_mask.sum()), len(uni.genes)),
                empirical_p=empirical_p(frac, null)), null


def run(study):
    cfg = study.config["statistics"]
    asd, dev = study.state["asd"], study.state["dev"]
    sets, long = study.state["chem_gene_sets"], study.state["exposure_long"]
    ctd_genes = set().union(*sets.values())
    all_u = study.state["brain_genes"] & ctd_genes
    pre_u = {g for g in all_u if g in dev.index and bool(dev.at[g, "prenatal_expressed"])}
    universes = {"all_brain_genes": all_u, "prenatally_expressed": pre_u}
    panels = {p: sorted(df["chem"].unique()) for p, df in long.groupby("panel")}
    all_panel_chems = {c for v in panels.values() for c in v}
    rng = np.random.default_rng(study.seed)
    B = cfg["null_draws"]

    rows, per_chem, nulls = [], [], {}
    for uname, genes in universes.items():
        uni = _Universe(genes, sets, cfg["min_null_chem_genes"])
        for tname, max_score in cfg["asd_tiers"].items():
            m = uni.mask(_tier_genes(asd, max_score))
            for panel, chems in panels.items():
                res, null = _test(uni, m, chems, all_panel_chems, B, rng, panel)
                res.update(universe=uname, asd_tier=tname, universe_size=len(uni.genes), kind="panel")
                rows.append(res)
                nulls[(panel, tname, uname)] = (null, res["obs_fraction"])
            for c in sorted(all_panel_chems):
                if len(uni.chem[c]) < 5:
                    continue
                res, _ = _test(uni, m, [c], all_panel_chems, max(500, B // 2), rng, c)
                res.update(universe=uname, asd_tier=tname, universe_size=len(uni.genes), kind="chemical",
                           panel=next(p for p, v in panels.items() if c in v))
                per_chem.append(res)
    panel_df, chem_df = pd.DataFrame(rows), pd.DataFrame(per_chem)
    for df in (panel_df, chem_df):
        df["fdr_q"] = bh_fdr(df["empirical_p"])
    study.save_table(panel_df, "overlap_panels")
    study.save_table(chem_df, "overlap_per_chemical")
    study.state.update(panel_stats=panel_df, chem_stats=chem_df, nulls=nulls, universes=universes)
    sig = panel_df[(panel_df.fdr_q < 0.05)]
    study.note(f"Overlap tests: {len(panel_df)} panel tests, {len(sig)} with FDR<0.05 vs size-matched null; "
               f"{int((chem_df.fdr_q < 0.05).sum())}/{len(chem_df)} per-chemical tests FDR<0.05")
