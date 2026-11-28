"""Reporter: figures + a self-contained Markdown report with mandatory interpretation guardrails."""
import datetime as dt

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

from .developmental import STAGES  # noqa: E402

NAME = "Reporter"
ROLE = "Assembles figures, tables, methods and honest limitations into report.md."
PANEL_LABEL = {"direct_particles": "Direct plastic particles", "additives_monomers": "Plastic additives/monomers"}


def md_table(df: pd.DataFrame, floatfmt="{:.3g}") -> str:
    if df is None or len(df) == 0:
        return "_none_\n"
    cells = lambda v: floatfmt.format(v) if isinstance(v, (float, np.floating)) and not pd.isna(v) else ("" if pd.isna(v) else str(v))  # noqa: E731
    lines = ["| " + " | ".join(map(str, df.columns)) + " |", "|" + "---|" * len(df.columns)]
    lines += ["| " + " | ".join(cells(v) for v in row) + " |" for row in df.itertuples(index=False)]
    return "\n".join(lines) + "\n"


def _fig_null(study):
    nulls = study.state["nulls"]
    keys = [(p, "sfari_score_le2", u) for p in PANEL_LABEL for u in ("all_brain_genes", "prenatally_expressed")]
    fig, axes = plt.subplots(2, 2, figsize=(9, 6), sharex=False)
    for ax, k in zip(axes.ravel(), keys):
        null, obs = nulls[k]
        ax.hist(null * 100, bins=30, color="#9aa7b4")
        ax.axvline(obs * 100, color="#c0392b", lw=2, label=f"observed {obs*100:.1f}%")
        ax.set_title(f"{PANEL_LABEL[k[0]]}\n{k[2].replace('_', ' ')}", fontsize=9)
        ax.set_xlabel("% of exposure-gene union that are SFARI score 1-2")
        ax.legend(fontsize=8)
    fig.suptitle("Observed autism-gene fraction vs size-matched random-chemical null", fontsize=11)
    fig.tight_layout()
    fig.savefig(study.out / "figures" / "null_distributions.png", dpi=150)
    plt.close(fig)


def _fig_heatmap(study, genes):
    long = study.state["exposure_long"]
    sub = long[long.gene.isin(genes)]
    mat = pd.DataFrame(0, index=genes, columns=sorted(sub.chem.unique()))
    for (g, c), df in sub.groupby(["gene", "chem"]):
        mat.loc[g, c] = 2 if (df.direction == "decrease").any() else 1
    fig, ax = plt.subplots(figsize=(max(6, 0.55 * mat.shape[1] + 3), max(4, 0.3 * len(genes) + 1.5)))
    ax.imshow(mat.values, cmap=matplotlib.colors.ListedColormap(["#f4f4f4", "#9ecae1", "#c0392b"]), aspect="auto", vmin=0, vmax=2)
    ax.set_xticks(range(mat.shape[1]), mat.columns, rotation=60, ha="right", fontsize=8)
    ax.set_yticks(range(len(genes)), genes, fontsize=8)
    ax.set_title("Tier A/B genes x chemicals (red = decreased expression/activity reported; blue = other interaction)", fontsize=9)
    fig.tight_layout()
    fig.savefig(study.out / "figures" / "gene_chemical_heatmap.png", dpi=150)
    plt.close(fig)


def _fig_traj(study, genes):
    dev = study.state["dev"]
    fig, ax = plt.subplots(figsize=(7, 4.5))
    for g in genes:
        ax.plot(range(4), dev.loc[g, STAGES].values, marker="o", lw=1.2, label=g)
    ax.set_xticks(range(4), ["early\n8-12 pcw", "mid\n13-24 pcw", "late\n25-37 pcw", "postnatal"])
    ax.set_ylabel("cortical expression, log2(RPKM+1)")
    ax.set_title("BrainSpan cortical expression of top-ranked genes")
    ax.legend(fontsize=7, ncol=2)
    fig.tight_layout()
    fig.savefig(study.out / "figures" / "prenatal_trajectories.png", dpi=150)
    plt.close(fig)


def run(study):
    S, cfg = study.state, study.config
    pr, ps, cs = S["priority"], S["panel_stats"], S["chem_stats"]
    ab = pr[pr.tier.isin(["A", "B"])]
    if len(ab):
        _fig_heatmap(study, ab.head(40).gene.tolist())
        _fig_traj(study, ab.head(10).gene.tolist())
    _fig_null(study)

    main = ps[(ps.asd_tier == "sfari_score_le2")].copy()
    main["panel"] = main["label"].map(PANEL_LABEL)
    tbl = main[["panel", "universe", "panel_genes", "asd_hits", "obs_fraction", "baseline_fraction",
                "fold_vs_baseline", "null_mean", "fold_vs_null", "hypergeom_p", "empirical_p", "fdr_q"]]
    chem = cs[(cs.asd_tier == "sfari_score_le2") & (cs.universe == "all_brain_genes")].sort_values("empirical_p")
    chem = chem[["panel", "label", "panel_genes", "asd_hits", "fold_vs_baseline", "fold_vs_null", "empirical_p", "fdr_q"]]
    chem = chem.rename(columns={"label": "chemical"})

    sig = main[(main.fdr_q < 0.05)]
    if len(sig):
        headline = ("At least one exposure panel shows more SFARI score 1-2 genes than size-matched random chemicals "
                    "(FDR<0.05): " + "; ".join(f"{r.panel} / {r.universe.replace('_', ' ')} (x{r.fold_vs_null:.2f} vs null)"
                                               for r in sig.itertuples()) + ".")
    else:
        headline = ("No exposure panel shows more SFARI score 1-2 genes than expected from size-matched random "
                    "chemicals at FDR<0.05. Raw enrichment vs. the genome background is best explained by study bias.")

    cols = ["gene", "sfari_score", "syndromic", "peak_stage", "prenatal_log2fc_vs_postnatal", "n_direct_chems",
            "n_additive_chems", "n_decrease_rows", "human_evidence", "promiscuity_pct", "lit_cooccurrence_count", "priority_score", "tier"]
    cols = [c for c in cols if c in pr.columns]
    top = pr[pr.tier.isin(["A", "B"])][cols].head(30)
    pw = S.get("pathways", pd.DataFrame())
    ppi = S.get("ppi")
    lit = S.get("lit", {})
    prov = study.provenance
    ds = pd.DataFrame([{"dataset": k, "retrieved_utc": v.get("retrieved_utc", ""), "sha256": v["sha256"][:12]} for k, v in prov["datasets"].items()])

    L = []
    L.append(f"# {cfg['study']['title']}\n")
    L.append(f"_Generated {dt.date.today()} by vlab {study.provenance['git_commit'][:8]} · seed {study.seed} · {cfg['study']['hypothesis_type']}_\n")
    L.append(f"**Question.** {cfg['study']['question'].strip()}\n")
    L.append("## Headline\n")
    L.append(f"- {headline}")
    L.append(f"- {int((pr.tier == 'A').sum())} tier-A, {int((pr.tier == 'B').sum())} tier-B (direct microplastic evidence) and "
             f"{int((pr.tier == 'C').sum())} tier-C (plastic-additive evidence only) SFARI genes, of {len(pr)} with any exposure evidence. "
             "Tiers are rule-based (see Methods), not statistical.")
    if lit.get("direct_count") is not None:
        L.append(f"- PubMed: {lit['direct_count']} records pair microplastics/nanoplastics with neurodevelopment/prenatal/placenta terms, of which "
                 f"{lit.get('autism_count')} mention autism. Titles are listed in section 4; they have not been manually curated, so treat counts as search yield, not evidence strength.")
    L.append("\n## Lab roster\n")
    L.append(md_table(pd.DataFrame(prov["agents"])[["agent", "role", "status", "seconds"]]))
    L.append("## Methods (auto-generated)\n")
    L.append("1. **Target genes**: SFARI Gene; tiers = score 1, score 1-2 (primary), all scored/syndromic.\n"
             "2. **Exposure genes**: CTD curated chemical-gene interactions (human, mouse, rat; rodent genes mapped by upper-cased symbol) "
             "for two panels: direct plastic particles and plastic additives/monomers.\n"
             "3. **Prenatal relevance**: BrainSpan cortical RNA-seq; donor-level means per stage; "
             f"prenatally expressed = mean prenatal RPKM >= {cfg['development']['prenatal_min_rpkm']}.\n"
             "4. **Statistics**: universe = BrainSpan genes with any CTD annotation. For each panel, every chemical is swapped for a random "
             f"CTD chemical of similar gene-set size ({cfg['statistics']['null_draws']} draws); empirical one-sided p on the autism-gene fraction; BH-FDR across tests. "
             "Hypergeometric p vs the genome background is shown only to illustrate how much study bias inflates it.\n"
             "5. **Tiers**: A = SFARI<=2, prenatally expressed, direct-particle (microplastic/polymer) evidence, decreased expression/activity reported, "
             ">=3 chemicals, and not chemically promiscuous (<90th percentile). B = SFARI<=2, prenatally expressed, direct-particle evidence. "
             "C = additive/monomer (leachate) evidence only. `priority_score` ranks within tier.\n")
    L.append("## 1. Is the overlap more than study bias predicts?\n")
    L.append(md_table(tbl))
    L.append("![null](figures/null_distributions.png)\n")
    L.append("### Per chemical (SFARI 1-2, all brain genes)\n")
    L.append(md_table(chem))
    L.append("## 2. Prioritized genes (tier A/B, top 30)\n")
    L.append(md_table(top))
    L.append("`promiscuity_pct` = percentile of how many distinct CTD chemicals hit the gene; values >= 90 suggest a generic stress-response gene rather than a specific vulnerability.\n")
    if len(ab):
        L.append("![heatmap](figures/gene_chemical_heatmap.png)\n\n![trajectories](figures/prenatal_trajectories.png)\n")
    L.append("## 3. Shared biology\n")
    if ppi:
        L.append(f"STRING (score >= {cfg['systems']['string_min_score']}): {ppi['edges']} interactions among the {ppi['genes']} tier A/B genes vs "
                 f"{ppi['null_mean']:.1f} expected in random same-size subsets of exposure-evidenced SFARI genes (empirical p = {ppi['empirical_p']:.3g}). "
                 f"Most-connected: {', '.join(f'{k} ({v})' for k, v in ppi['hubs'].items())}. "
                 "Caution: well-studied hub genes also accumulate more chemical-interaction records, so this connectivity signal is partly expected from study bias and is not specific evidence of a shared mechanism.\n")
    L.append("Pathway terms below are tier A/B versus all other exposure-evidenced SFARI genes (so generic neurodevelopment terms are not expected to appear by construction).\n")
    L.append(md_table(pw.head(15)) if len(pw) else "_No significant pathway terms (or g:Profiler unavailable)._\n")
    L.append("## 4. What the literature already says\n")
    if lit.get("direct"):
        L.append(md_table(pd.DataFrame(lit["direct"])[["pmid", "date", "journal", "title"]]))
    zeros = [g for g, (c, _) in lit.get("gene_counts", {}).items() if c == 0]
    L.append(f"Of {len(lit.get('gene_counts', {}))} top genes checked, {len(zeros)} have **no** PubMed record linking them to autism/neurodevelopment and "
             f"plastic chemicals: {', '.join(zeros) or 'none'}. These are the least-explored leads.\n")
    L.append("## Limitations and interpretation guardrails (read before citing)\n")
    L.append("- **Association, not causation.** CTD curates reported interactions, often in vitro, at high doses, in cell lines or adult animals; presence of an edge does not mean exposure at realistic prenatal doses alters the gene.\n"
             "- **Microplastic-specific data are sparse and heterogeneous**; many 'direct particle' edges come from a few nanoplastic omics screens. Additive/monomer data (bisphenols, phthalates) are far richer and may reflect leachates, not particles.\n"
             "- **Study bias** (well-studied genes get more edges) is addressed by the size-matched null but not eliminated; promiscuity is reported per gene.\n"
             "- **Autism-gene sets are not exposure-susceptibility sets.** SFARI genes come largely from de novo variant studies; non-genetic mechanisms (e.g., placental, maternal immune, epigenetic) are not captured.\n"
             "- **Placenta, maternal-fetal transfer and dose** are not modeled here. Species mapping is by symbol only.\n"
             "- **Hypotheses only.** Validate in placenta/cord-blood cohorts, iPSC-derived cortical organoids, or rodent prenatal exposure models before any health claim.\n")
    L.append("## Provenance\n")
    L.append(md_table(ds))
    L.append("Notes:\n\n" + "\n".join(f"- {n}" for n in prov["notes"]) + "\n")
    (study.out / "report.md").write_text("\n".join(L))
    study.note(f"Report written to {study.out / 'report.md'}")
