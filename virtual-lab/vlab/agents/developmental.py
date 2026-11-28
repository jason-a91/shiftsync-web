"""Developmental biologist: when and where each gene is expressed in the human fetal brain (BrainSpan)."""
import zipfile

import numpy as np
import pandas as pd

NAME = "Developmental Biologist"
ROLE = "Uses BrainSpan RNA-seq (8-37 pcw to adulthood) to decide which genes are active prenatally in cortex."
URL = "https://www.brainspan.org/api/v2/well_known_file_download/267666525"
STAGES = ["early_prenatal", "mid_prenatal", "late_prenatal", "postnatal"]


def _age_weeks(a: str) -> float:
    n, unit = a.split()
    n = float(n)
    return n if unit == "pcw" else 40 + n * (4.345 if unit.startswith("mo") else 52.18)


def _stage(a: str) -> str:
    w = _age_weeks(a)
    if "pcw" not in a:
        return "postnatal"
    return "early_prenatal" if w <= 12 else "mid_prenatal" if w <= 24 else "late_prenatal"


def run(study):
    cfg = study.config["development"]
    path = study.fetch("brainspan_genes", URL, "brainspan_genes_matrix_csv.zip")
    z = zipfile.ZipFile(path)
    cols = pd.read_csv(z.open("columns_metadata.csv"))
    rows = pd.read_csv(z.open("rows_metadata.csv"))
    expr = pd.read_csv(z.open("expression_matrix.csv"), header=None, index_col=0)
    assert expr.shape == (len(rows), len(cols)), "BrainSpan matrix/metadata shape mismatch"

    cols["stage"] = cols["age"].map(_stage)
    keep = cols["structure_acronym"].isin(cfg["cortex_regions"]).to_numpy()
    sub = np.log2(expr.iloc[:, keep].to_numpy(dtype=float) + 1.0)
    meta = cols[keep].reset_index(drop=True)
    # Donor-level means first, so donors with many samples don't dominate a stage.
    frame = pd.DataFrame(sub.T, columns=rows["gene_symbol"].str.upper().to_numpy())
    frame["donor"], frame["stage"] = meta["donor_name"].to_numpy(), meta["stage"].to_numpy()
    donor_stage = frame.groupby(["donor", "stage"]).mean()
    stage_mean = donor_stage.groupby("stage").mean().T.reindex(columns=STAGES)  # gene x stage
    stage_mean = stage_mean.groupby(level=0).max()  # duplicate symbols -> keep the most expressed
    n_donors = donor_stage.reset_index().groupby("stage")["donor"].nunique().reindex(STAGES).to_dict()

    dev = stage_mean.copy()
    dev["prenatal_mean"] = dev[STAGES[:3]].mean(axis=1)
    dev["prenatal_log2fc"] = dev["prenatal_mean"] - dev["postnatal"]
    thr = np.log2(cfg["prenatal_min_rpkm"] + 1.0)
    dev["prenatal_expressed"] = dev["prenatal_mean"] >= thr
    dev["peak_stage"] = dev[STAGES].idxmax(axis=1)
    study.state["dev"] = dev
    study.state["brain_genes"] = set(dev.index)
    study.note(f"BrainSpan: {len(dev)} genes; cortical samples used={int(keep.sum())}; donors per stage={n_donors}; "
               f"prenatal-expressed genes (RPKM>={cfg['prenatal_min_rpkm']})={int(dev.prenatal_expressed.sum())}")
