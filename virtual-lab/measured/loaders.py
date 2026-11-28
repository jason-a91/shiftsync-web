"""One loader per pre-specified series. Each returns a Dataset on HUMAN gene symbols with fixed, pre-declared contrasts."""
import glob, os, re
from dataclasses import dataclass, field
import numpy as np, pandas as pd
from scipy.stats import norm
import ortho, probe

RAW = os.path.join(os.path.dirname(__file__), "raw")

@dataclass
class Dataset:
    acc: str; cls: str; system: str; species: str; kind: str      # kind: counts | norm | stat
    expr: pd.DataFrame = None; group: pd.Series = None; cov: pd.DataFrame = None
    stat: pd.Series = None; mean_expr: pd.Series = None; note: str = ""; primary: bool = True; contrast: str = ""

def _collapse(df, keep="mean"):
    """Collapse duplicate human symbols, keeping the best-expressed row."""
    df = df[df.index.notna()]
    order = np.argsort(-df.mean(axis=1).values, kind="stable")       # positional: label-based .loc explodes on duplicated labels
    df = df.iloc[order]; return df[~df.index.duplicated(keep="first")]

def _to_human(df, species, how="symbol"):
    if species == "human": df = df.copy(); df.index = df.index.astype(str).str.upper(); return _collapse(df)
    if how == "symbol": m = ortho.hom_map(species)
    elif how == "entrez": m = ortho.hom_map(species, "EntrezGene ID")
    else: m = ortho.orth_ensembl(list(df.index), {"mouse": "mmusculus", "rat": "rnorvegicus"}[species])
    df = df.copy(); df.index = pd.Index([m.get(str(i)) for i in df.index]); return _collapse(df)

def _grp(samples, is_exp):  # Series: 1 = exposed, 0 = control
    return pd.Series([int(is_exp(s)) for s in samples], index=samples)

def gse256038(size="50", primary=True):
    d = pd.read_csv(f"{RAW}/GSE256038/GSE256038_DifferentialExpression_MicroPlastics_Astrocytes_Gill_{size}.tsv.gz", sep="\t")
    fc, p = d["FoldChange_D_vs_A"].values, d["padj_D_vs_A"].clip(1e-300, 1).values
    z = np.sign(fc) * norm.isf(p / 2)                      # sign from fold-change, magnitude from adjusted p
    s = pd.Series(z, index=d["Gene_name"].values); s = s[~s.index.duplicated()]
    m = ortho.hom_map("rat"); s.index = [m.get(g) for g in s.index]; s = s[s.index.notna()]
    s = s.loc[s.abs().sort_values(ascending=False).index]; s = s[~s.index.duplicated()]
    return Dataset("GSE256038" if primary else "GSE256038_500nm", "plastic", "rat fetal NSC-derived astrocytes", "rat", "stat", stat=s, primary=primary,
                   contrast=f"{size} nm PS, 100 ug/ml vs control", note="authors' padj; expression proxy = BrainSpan")

def _gsm_counts(acc, pat, label_from, species, how="symbol", col=1, skip=0):
    pass

def gse276033():
    fs = sorted(glob.glob(f"{RAW}/GSE276033/GSM*.txt.gz")); cols = {}
    for f in fs:
        d = pd.read_csv(f, sep="\t", encoding="utf-16"); lab = os.path.basename(f).split("_", 1)[1].replace(".txt.gz", "")
        cols[lab] = d.set_index(d.columns[2])[d.columns[1]]          # symbol -> value
    x = pd.DataFrame({k: v[~v.index.duplicated()] for k, v in cols.items()})
    x = _to_human(x, "mouse"); kind = "counts" if np.allclose(x.values, np.round(x.values)) else "norm"
    return Dataset("GSE276033", "plastic", "mouse placenta (decidua+trophoblast), PS-NP 10 mg/L", "mouse", kind, expr=x, group=_grp(x.columns, lambda s: s.startswith("H")), contrast="10 mg/L PS-NP vs untreated")

def gse264018():
    cols = {}
    for f in sorted(glob.glob(f"{RAW}/GSE264018/GSM*_FPKM*.gz")):
        d = pd.read_csv(f, sep="\t", index_col=0); lab = re.search(r"GSM\d+_(\w+?)_FPKM", os.path.basename(f)).group(1); cols[lab] = d.iloc[:, 0]
    x = _to_human(pd.DataFrame({k: v[~v.index.duplicated()] for k, v in cols.items()}), "mouse")
    return Dataset("GSE264018", "plastic", "mouse whole brain, PS-NP", "mouse", "norm", expr=x, group=_grp(x.columns, lambda s: s.startswith("PS")), contrast="PS-NP vs water")

def gse243612():
    d = pd.read_csv(f"{RAW}/GSE243612/GSE243612_raw_counts.txt.gz", sep="\t", index_col=0)
    x = _to_human(d, "rat")
    return Dataset("GSE243612", "plastic", "rat primary microglia, PS-NP 24h", "rat", "counts", expr=x, group=_grp(x.columns, lambda s: s.startswith("NPS")), contrast="PS-NP vs IR-813 dye control")

def gse305223():
    cols = {}   # two batches: Control_1 pairs with 0.1 mg/mL (Gene_Name), Control_2 pairs with 1 mg/mL (Gene_Symbol); highest dose uses its own batch control
    for f in sorted(glob.glob(f"{RAW}/GSE305223/*.xlsx")):
        lab = os.path.basename(f).split("_", 1)[1].replace(".xlsx", "")
        if not (lab.startswith("Control_2") or lab.startswith("1_mg")): continue
        d = pd.read_excel(f); d = d[d["Gene_Biotype"] == "protein_coding"]; cols[lab] = d.set_index("Gene_Symbol").iloc[:, -1]
    x = pd.DataFrame({k: v[~v.index.duplicated()] for k, v in cols.items()})
    return Dataset("GSE305223", "plastic", "mouse 4-cell embryos, nanoplastics 1 mg/mL", "mouse", "norm", expr=_to_human(x, "mouse"),
                   group=_grp(x.columns, lambda s: s.startswith("1_mg")), primary=False, contrast="1 mg/mL NP vs batch-matched control (secondary series)")

def gse266401():
    d = pd.read_csv(f"{RAW}/GSE266401/GSE266401_gene_counts.csv.gz", index_col=0, encoding="utf-8-sig")
    d = d[["S2", "S6", "S9", "S3", "S7", "S11"]]
    return Dataset("GSE266401", "bpa_phthalate", "mouse fetal cortex GD15.5, prenatal BPA 50 ug/kg (male)", "mouse", "counts", expr=_to_human(d, "mouse"),
                   group=_grp(d.columns, lambda s: s in ("S3", "S7", "S11")), contrast="BPA vs vehicle")

def gse141322():
    raw = pd.read_csv(f"{RAW}/GSE141322/GSE141322_coding.all.combine.tpm.txt.gz", sep="\t", header=None, index_col=0, low_memory=False)
    samp, trt, sex = raw.loc["Sample"].astype(str), raw.loc["Treatment"], raw.loc["Gender"]
    x = raw.drop(index=[i for i in raw.index if i in ("Sample", "Treatment", "Gender") or str(i).lower() in ("sample", "treatment", "gender")]).apply(pd.to_numeric, errors="coerce")
    keep = trt.isin(["BPA", "CTL"]).values; x = x.loc[:, keep]; x.columns = [f"s{c}" for c in samp[keep]]
    ids = list(x.index); how = "ensembl" if str(ids[0]).startswith("ENSMUSG") else "symbol"
    if how == "ensembl": x.index = [str(i).split(".")[0] for i in x.index]
    x = _to_human(x, "mouse", how)
    g = pd.Series((trt[keep] == "BPA").astype(int).values, index=x.columns); cov = pd.DataFrame({"sex": sex[keep].values}, index=x.columns)
    return Dataset("GSE141322", "bpa_phthalate", "mouse placenta E12.5, prenatal BPA", "mouse", "norm", expr=x, group=g, cov=cov, contrast="BPA vs control (sex covariate)")

def gse249012():
    cols, sexes, grp = {}, {}, {}
    for f in sorted(glob.glob(f"{RAW}/GSE249012/GSM*.gene.txt.gz")):
        lab = re.search(r"GSM\d+_RNA-seq_(\w+?_PFC_\w+?_rep\d)", os.path.basename(f)).group(1)
        import gzip
        with gzip.open(f, "rt") as fh: rows = [l.rstrip("\n").split("\t") for l in fh if l.startswith("ENSMUSG")]
        cols[lab] = pd.Series({r[0]: int(r[-1]) for r in rows}); sexes[lab] = lab.split("_")[0]; grp[lab] = int("BPA" in lab)
    x = pd.DataFrame(cols); x.index = [str(i).split(".")[0] for i in x.index]
    x = _to_human(x, "mouse", "ensembl")
    return Dataset("GSE249012", "bpa_phthalate", "mouse adult PFC after prenatal BPA 40 ug/kg", "mouse", "counts", expr=x, group=pd.Series(grp)[x.columns],
                   cov=pd.DataFrame({"sex": pd.Series(sexes)[x.columns]}), contrast="BPA vs corn oil (sex covariate)")

def gse102849():
    d = pd.read_csv(f"{RAW}/GSE102849/GSE102849_read_counts.txt.gz", sep=r"\s+", index_col=0)
    return Dataset("GSE102849", "bpa_phthalate", "mouse adult brain after gestational/lactational BPA 50 mg/kg diet", "mouse", "counts", expr=_to_human(d, "mouse"),
                   group=_grp(d.columns, lambda s: s in ("BRSEQ04", "BRSEQ09", "BRSEQ11", "BRSEQ12")), contrast="BPA vs control diet")

def gse120224():
    ss = probe.samples("GSE120224"); cols, grp, stg = {}, {}, {}
    for s in ss:
        tr = [c for c in s["ch"] if c.startswith("treatment")][0].split(": ")[1].strip(); day = [c for c in s["ch"] if c.startswith("day")][0].split(": ")[1].strip()
        if tr not in ("DMSO", "BPA"): continue
        f = glob.glob(f"{RAW}/GSE120224/{s['gsm']}_*.gz")[0]; d = pd.read_csv(f, sep="\t", index_col=0, dtype={0: str})
        cols[s["gsm"]] = d["expected_count"]; grp[s["gsm"]] = int(tr == "BPA"); stg[s["gsm"]] = f"d{day}" + ("_NPC" if "NPC" in s["title"] else "_RA" if "RA" in s["title"] else "")
    x = pd.DataFrame({k: v[~v.index.duplicated()] for k, v in cols.items()}).round()
    x = _to_human(x, "mouse", "entrez")
    return Dataset("GSE120224", "bpa_phthalate", "mouse ESC neural differentiation, BPA", "mouse", "counts", expr=x, group=pd.Series(grp)[x.columns],
                   cov=pd.DataFrame({"stage": pd.Series(stg)[x.columns]}), contrast="BPA vs DMSO, stage-paired (pseudo-replicated)")

def gse274212():
    d = pd.read_csv(f"{RAW}/GSE274212/GSE274212_raw_readcount.csv.gz", index_col=1, encoding="utf-8-sig").drop(columns=["Gene_ID"])
    d = d[[c for c in d.columns if c.startswith(("VC", "Mix"))]]; d = d.groupby(level=0).max()
    return Dataset("GSE274212", "bpa_phthalate", "human ReNcell neurospheres, phthalate mixture 100 uM", "human", "counts", expr=_to_human(d, "human"),
                   group=_grp(d.columns, lambda s: s.startswith("Mix")), contrast="4-phthalate mixture vs vehicle")

def gse217210():
    ss = probe.samples("GSE217210"); cols, grp, sex = {}, {}, {}
    for s in [q for q in ss if q["title"].startswith("Primary")]:
        tr = [c for c in s["ch"] if c.startswith("treatment")][0].split(": ")[1]
        if tr not in ("DMSO", "180uM MEHP"): continue
        f = glob.glob(f"{RAW}/GSE217210/{s['gsm']}_*.tsv.gz")[0]; d = pd.read_csv(f, sep="\t", index_col=0)
        cols[s["gsm"]] = d["est_counts"]; grp[s["gsm"]] = int(tr != "DMSO"); sex[s["gsm"]] = [c for c in s["ch"] if c.startswith("genotype")][0].split(": ")[1]
    x = pd.DataFrame(cols); m = ortho.enst_to_symbol([str(i).split(".")[0] for i in x.index]); x.index = [m.get(str(i).split(".")[0]) for i in x.index]
    x = x[x.index.notna()].groupby(level=0).sum().round()
    return Dataset("GSE217210", "bpa_phthalate", "human primary syncytiotrophoblasts, MEHP 180 uM", "human", "counts", expr=x, group=pd.Series(grp)[x.columns],
                   cov=pd.DataFrame({"sex": pd.Series(sex)[x.columns]}), contrast="180 uM MEHP vs DMSO (sex covariate)")

def gse217951(analogue="BPF", primary=True):
    d = pd.read_csv(f"{RAW}/GSE217951/GSE217951_{analogue}vsDMSO_deg.xls.gz", sep="\t", low_memory=False)
    d = d[d["gene_name"].notna() & (d["gene_name"] != "-")]
    z = np.sign(d["log2FoldChange"]) * norm.isf(d["pvalue"].clip(1e-300, 1) / 2); z.index = d["gene_name"].str.upper()
    cols = [c for c in d.columns if re.match(rf"({analogue}|DMSO)_[A-E]$", c)]
    me = pd.Series(d[cols].mean(axis=1).values, index=z.index)
    ok = z.notna(); z, me = z[ok], me[ok]; z = z[~z.index.duplicated()]; me = me[~me.index.duplicated()]
    return Dataset("GSE217951" if primary else f"GSE217951_{analogue}", "bpa_phthalate", f"human SH-SY5Y neuronal cells, {analogue}", "human", "stat",
                   stat=z, mean_expr=me, primary=primary, contrast=f"{analogue} vs DMSO (authors' p-values)")

ALL = [lambda: gse256038("50"), lambda: gse256038("500", False), gse276033, gse264018, gse243612,
       gse266401, gse141322, gse249012, gse102849, gse120224, gse274212, gse217210, lambda: gse217951("BPF"), lambda: gse217951("BPS", False)]
