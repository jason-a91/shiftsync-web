"""Exploratory specificity benchmark: is the SFARI effect more extreme than size-matched control gene sets (GO / DisGeNET / MGI phenotype)?"""
import os, sys, numpy as np, pandas as pd
HERE = os.path.dirname(__file__); sys.path.insert(0, HERE); import analysis
analysis.B = int(os.environ.get("CTRL_DRAWS", 200)); N_SETS = int(os.environ.get("N_SETS", 200))
rng = np.random.default_rng(99); MODE = os.environ.get("MODE", "abs")
ref = analysis.reference(); s12 = set(ref.index[ref.sfari_score.le(2)])
pool = {}
for lib in ["DisGeNET", "GO_Biological_Process_2023", "MGI_Mammalian_Phenotype_Level_4_2024"]:
    for l in open(f"{HERE}/../data/enrichr/{lib}.txt").read().strip().split("\n"):
        f = l.split("\t"); genes = {g.upper() for g in f[2:] if g and g != "disease"}
        if 300 <= len(genes) <= 2000 and len(genes & s12) / len(genes) < 0.25 and len(genes & s12) / len(s12) < 0.25: pool[f"{lib}:{f[0][:60]}"] = genes
names = sorted(pool); print("eligible control sets:", len(names)); pick = list(rng.choice(names, size=min(N_SETS, len(names)), replace=False))
rows = []
for f in sorted(os.listdir(f"{HERE}/results/de")):
    acc = f[:-4]; r = pd.read_csv(f"{HERE}/results/de/{f}", index_col=0); r = r[~r.index.duplicated()]
    n_s = int(r.index.isin(s12).sum()); k = 0
    for nm in pick:
        n = int(r.index.isin(pool[nm]).sum())
        if not (0.5 * n_s <= n <= 2.0 * n_s): continue
        t = analysis.set_test(r, pool[nm], rng, MODE)
        if t: rows.append(dict(acc=acc, control_set=nm, n_genes=t["n_genes"], effect_z=t["effect_z"])); k += 1
    print(acc, "controls used:", k, flush=True)
pd.DataFrame(rows).to_csv(f"{HERE}/results/control_sets" + ("" if MODE == "abs" else "_" + MODE) + ".csv", index=False)
