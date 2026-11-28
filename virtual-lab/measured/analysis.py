"""Pre-specified analysis: per-series DE -> expression-matched rank test for SFARI genes -> within-class Stouffer meta-analysis."""
import os, sys, warnings
import numpy as np, pandas as pd
from scipy.stats import norm
warnings.filterwarnings("ignore")
HERE = os.path.dirname(__file__); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, ".."))
RES = os.path.join(HERE, "results"); os.makedirs(f"{RES}/de", exist_ok=True)
B = int(os.environ.get("NULL_DRAWS", 10000)); SEED = 20260101

def reference():
    p = f"{HERE}/../data/ref_genes.csv"
    if not os.path.exists(p):
        from vlab.core import Study
        from vlab.agents import geneticist, developmental
        st = Study(f"{HERE}/../studies/microplastics_asd_prenatal.yaml"); geneticist.run(st); developmental.run(st)
        asd, dev = st.state["asd"], st.state["dev"]
        r = dev[["prenatal_expressed"]].copy(); r["brain_mean"] = dev[developmental.STAGES].mean(axis=1)
        r["sfari_score"] = asd["sfari_score"].reindex(r.index); r["sfari_any"] = r.index.isin(asd.index)
        extra = asd.loc[~asd.index.isin(r.index)]
        r = pd.concat([r, pd.DataFrame({"sfari_score": extra.sfari_score, "sfari_any": True}, index=extra.index)])
        r.to_csv(p)
    return pd.read_csv(p, index_col=0)

def ols_t(Y, g, cov):
    """Per-gene OLS t-statistic for group, log2(x+1) data, optional categorical covariates."""
    X = [np.ones(len(g)), g.values.astype(float)]
    if cov is not None:
        for c in cov.columns:
            for lv in sorted(cov[c].unique())[1:]: X.append((cov[c] == lv).values.astype(float))
    X = np.column_stack(X); XtXi = np.linalg.pinv(X.T @ X); beta = Y @ X @ XtXi
    resid = Y - beta @ X.T; df = max(X.shape[0] - X.shape[1], 1); s2 = (resid ** 2).sum(axis=1) / df
    se = np.sqrt(np.maximum(s2 * XtXi[1, 1], 1e-12)); return pd.Series(beta[:, 1] / se, index=None)

def de(ds, ref):
    if ds.kind == "stat":
        me = ds.mean_expr if ds.mean_expr is not None else ref["brain_mean"].reindex(ds.stat.index)
        return pd.DataFrame({"stat": ds.stat, "mean_expr": np.log2(me + 1) if ds.mean_expr is not None else me}).dropna()
    x = ds.expr.loc[:, ds.group.index].fillna(0); g = ds.group[x.columns]   # gene absent from a sample file = zero
    if ds.kind == "counts":
        x = x[x.mean(axis=1) >= 5]
        from pydeseq2.dds import DeseqDataSet; from pydeseq2.ds import DeseqStats
        meta = pd.DataFrame({"group": np.where(g == 1, "exp", "ctrl")}, index=x.columns)
        terms = []
        if ds.cov is not None:
            for c in ds.cov.columns: meta[c] = ds.cov.loc[x.columns, c].astype(str).values; terms.append(c)
        dds = DeseqDataSet(counts=x.T.astype(int), metadata=meta, design="~ " + " + ".join(terms + ["group"]), quiet=True); dds.deseq2()
        st = DeseqStats(dds, contrast=["group", "exp", "ctrl"], quiet=True); st.summary()
        r = st.results_df; return pd.DataFrame({"stat": r["stat"], "mean_expr": np.log2(x.mean(axis=1) + 1)}).dropna()
    x = x[x.mean(axis=1) >= 0.5]; Y = np.log2(x.values + 1)
    t = ols_t(Y, g, None if ds.cov is None else ds.cov.loc[x.columns]); t.index = x.index
    return pd.DataFrame({"stat": t, "mean_expr": np.log2(x.mean(axis=1) + 1)}).replace([np.inf, -np.inf], np.nan).dropna()

def set_test(res, gene_set, rng, mode="abs"):
    genes = res.index[res.index.isin(gene_set)]; n = len(genes)
    if n < 10: return None
    a = res["stat"].abs() if mode == "abs" else res["stat"]
    rk = a.rank(pct=True); dec = pd.qcut(res["mean_expr"].rank(method="first"), 10, labels=False)
    insel = res.index.isin(gene_set); obs = rk[insel].mean(); null = np.zeros(B)
    for d in range(10):
        k = int((insel & (dec == d)).sum()); pool = rk[(~insel) & (dec == d)].values
        if k == 0 or len(pool) < k: continue
        null += np.take(pool, np.argpartition(rng.random((B, len(pool))), k - 1, axis=1)[:, :k]).sum(axis=1)
    null /= n
    sd = null.std(); out = dict(n_genes=n, observed=obs, null_mean=null.mean(), effect_z=(obs - null.mean()) / sd)
    out["p_high"] = (1 + (null >= obs).sum()) / (B + 1); out["p_low"] = (1 + (null <= obs).sum()) / (B + 1); return out

def run():
    from loaders import ALL
    ref = reference(); rng = np.random.default_rng(SEED)
    s12 = set(ref.index[ref.sfari_score.le(2)]); s1 = set(ref.index[ref.sfari_score.eq(1)]); sall = set(ref.index[ref.sfari_any])
    pre = set(ref.index[ref.prenatal_expressed.fillna(False).astype(bool)])
    sets = {"sfari12": s12, "sfari1": s1, "sfari_all": sall, "sfari12_prenatal": s12 & pre}
    rows = []
    for mk in ALL:
        ds = mk(); cache = f"{RES}/de/{ds.acc}.csv"
        if os.path.exists(cache): r = pd.read_csv(cache, index_col=0)
        else: r = de(ds, ref); r.to_csv(cache)
        r = r[~r.index.duplicated()]
        nsamp = 8 if ds.kind == "stat" else int(len(ds.group))
        for sname, gs in sets.items():
            for mode in ("abs", "signed"):
                t = set_test(r, gs, rng, mode)
                if t: rows.append(dict(acc=ds.acc, cls=ds.cls, primary=ds.primary, system=ds.system, contrast=ds.contrast, kind=ds.kind, n_samples=nsamp, n_tested=len(r), set=sname, mode=mode, **t))
        print(f"{ds.acc:16s} genes={len(r):6d} done", flush=True)
    pd.DataFrame(rows).to_csv(f"{RES}/per_dataset_tests.csv", index=False)

if __name__ == "__main__": run()
