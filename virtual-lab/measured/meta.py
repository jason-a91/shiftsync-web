"""Within-class weighted Stouffer meta-analysis (one primary contrast per series), leave-one-out, plots."""
import os, numpy as np, pandas as pd
from scipy.stats import norm
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
HERE = os.path.dirname(__file__); RES = f"{HERE}/results"
CLS = {"plastic": "Micro/nanoplastics", "bpa_phthalate": "BPA / phthalates"}
t = pd.read_csv(f"{RES}/per_dataset_tests.csv")

def zof(p): return norm.isf(np.clip(p, 1e-12, 1 - 1e-12))
def stouffer(z, w): return float((w * z).sum() / np.sqrt((w ** 2).sum()))
def meta_rows(df, label, direction):
    z = df["z"].values; w = np.sqrt(df["n_samples"].values.astype(float)); Z = stouffer(z, w); p = float(norm.sf(Z))
    loo = [norm.sf(stouffer(np.delete(z, i), np.delete(w, i))) for i in range(len(z))] if len(z) > 2 else [np.nan]
    consistent = float(np.mean(df["effect_z"].values * (-1 if direction == "down" else 1) > 0))
    return dict(**label, k_series=len(z), Z=Z, p=p, loo_max_p=float(np.nanmax(loo)), frac_consistent=consistent,
                series=",".join(df["acc"]), per_series_p=";".join(f"{x:.3f}" for x in df["p_dir"]))

rows = []
for (cls, sname, mode), d in t.groupby(["cls", "set", "mode"]):
    for primary_only in (True, False):
        dd = d[d.primary] if primary_only else d
        if dd.empty: continue
        for direction in (["perturbed"] if mode == "abs" else ["down", "up"]):
            x = dd.copy(); x["p_dir"] = x["p_low"] if direction == "down" else x["p_high"]; x["z"] = zof(x["p_dir"])
            rows.append(meta_rows(x, dict(cls=cls, set=sname, mode=mode, direction=direction, primary_series_only=primary_only), direction))
m = pd.DataFrame(rows)
conf = (m.set == "sfari12") & (m["mode"] == "abs") & m.primary_series_only
m["family"] = np.where(conf, "confirmatory (alpha=0.025)", "exploratory")
ex = m.family == "exploratory"
from scipy.stats import rankdata
p = m.loc[ex, "p"].values; n = len(p); order = np.argsort(p); q = np.empty(n); q[order] = np.minimum.accumulate((p[order] * n / (np.arange(n) + 1))[::-1])[::-1]
m.loc[ex, "fdr_q"] = np.minimum(q, 1)
m.to_csv(f"{RES}/meta_tests.csv", index=False)
# plastic vs BPA difference (primary, sfari12, abs)
a = m[conf].set_index("cls")
if {"plastic", "bpa_phthalate"} <= set(a.index):
    dz = (a.loc["plastic", "Z"] - a.loc["bpa_phthalate", "Z"]) / np.sqrt(2); print("plastic - bpa Z diff:", round(dz, 2), "two-sided p", round(2 * norm.sf(abs(dz)), 3))
# forest-style figure
pr = t[(t.set == "sfari12") & (t["mode"] == "abs")].copy().sort_values(["cls", "acc"])
fig, ax = plt.subplots(figsize=(8, 0.42 * len(pr) + 1.6)); col = {"plastic": "#c0392b", "bpa_phthalate": "#2c6e9b"}
for i, r in enumerate(pr.itertuples()):
    ax.plot(r.effect_z, i, "o", color=col[r.cls], alpha=1 if r.primary else 0.4, ms=8)
ax.axvline(0, color="#888", lw=1); ax.set_yticks(range(len(pr))); ax.set_yticklabels([f"{r.acc}  (n={r.n_samples})" + ("" if r.primary else " [sens.]") for r in pr.itertuples()], fontsize=8)
ax.invert_yaxis(); ax.set_xlabel("SFARI 1-2 genes: effect vs expression-matched random genes (z; >0 = more perturbed)")
ax.set_title("Are autism-risk genes more perturbed than expected?\nred = microplastics, blue = BPA/phthalates", fontsize=10); fig.tight_layout(); fig.savefig(f"{RES}/per_series_effects.png", dpi=150)
pd.set_option("display.width", 250); pd.set_option("display.max_colwidth", 40)
print(m[conf][["cls", "k_series", "Z", "p", "loo_max_p", "frac_consistent", "per_series_p"]].round(4).to_string(index=False))
