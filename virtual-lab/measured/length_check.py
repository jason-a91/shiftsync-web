"""Robustness (exploratory): re-run the SFARI signed-shift test matching on expression decile x gene-length tercile.
Length proxy = union-exon length (featureCounts, GSE249012, mouse) mapped to human orthologs."""
import os, sys, gzip, glob, numpy as np, pandas as pd
HERE = os.path.dirname(__file__); sys.path.insert(0, HERE); import analysis, ortho
B = 5000
p = f"{HERE}/../data/gene_length_proxy.csv"
if not os.path.exists(p):
    f = sorted(glob.glob(f"{HERE}/raw/GSE249012/GSM*.gene.txt.gz"))[0]
    with gzip.open(f, "rt") as fh: rows = [l.rstrip("\n").split("\t") for l in fh if l.startswith("ENSMUSG")]
    L = pd.Series({r[0].split(".")[0]: int(r[-2]) for r in rows}); m = ortho.orth_ensembl(list(L.index), "mmusculus")
    h = pd.DataFrame({"len": L.values, "sym": [m[i] for i in L.index]}).dropna().sort_values("len", ascending=False).drop_duplicates("sym")
    h.set_index("sym")["len"].to_csv(p)
L = pd.read_csv(p, index_col=0).iloc[:, 0]
ref = analysis.reference(); s12 = set(ref.index[ref.sfari_score.le(2)])
print("median exon length SFARI12 vs others:", int(L.reindex(list(s12)).median()), int(L[~L.index.isin(s12)].median()))
rng = np.random.default_rng(11); rows = []
for fn in sorted(os.listdir(f"{HERE}/results/de")):
    acc = fn[:-4]; r = pd.read_csv(f"{HERE}/results/de/{fn}", index_col=0); r = r[~r.index.duplicated()]
    r = r[r.index.isin(L.index)]; ln = L.reindex(r.index)
    dec = pd.qcut(r["mean_expr"].rank(method="first"), 10, labels=False); lt = pd.qcut(ln.rank(method="first"), 3, labels=False)
    for mode in ("signed", "abs"):
        a = r["stat"] if mode == "signed" else r["stat"].abs(); rk = a.rank(pct=True); ins = r.index.isin(s12); obs = rk[ins].mean(); n = int(ins.sum()); null = np.zeros(B)
        for d in range(10):
            for l in range(3):
                msk = (dec == d) & (lt == l); k = int((ins & msk).sum()); pool = rk[(~ins) & msk].values
                if k == 0 or len(pool) < k: continue
                null += np.take(pool, np.argpartition(rng.random((B, len(pool))), k - 1, axis=1)[:, :k]).sum(axis=1)
        null /= n; z = (obs - null.mean()) / null.std()
        rows.append(dict(acc=acc, mode=mode, n_genes=n, effect_z_expr_len=z, p_low=(1 + (null <= obs).sum()) / (B + 1), p_high=(1 + (null >= obs).sum()) / (B + 1)))
d = pd.DataFrame(rows); d.to_csv(f"{HERE}/results/length_matched_tests.csv", index=False)
o = pd.read_csv(f"{HERE}/results/per_dataset_tests.csv"); o = o[o.set == "sfari12"][["acc", "mode", "effect_z"]].rename(columns={"effect_z": "effect_z_expr_only"})
x = d.merge(o, on=["acc", "mode"]); pd.set_option("display.width", 200)
print(x[x["mode"] == "signed"].round(3).to_string(index=False))
