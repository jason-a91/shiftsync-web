"""Is the SFARI signed shift autism-specific, or shared by any neuronal gene set? (exploratory)"""
import os, re, sys, numpy as np, pandas as pd
HERE = os.path.dirname(__file__); sys.path.insert(0, HERE); import analysis
analysis.B = 200; rng = np.random.default_rng(5)
ref = analysis.reference(); s12 = set(ref.index[ref.sfari_score.le(2)])
pool = {}
for l in open(f"{HERE}/../data/enrichr/GO_Biological_Process_2023.txt").read().strip().split("\n"):
    f = l.split("\t"); g = {x.upper() for x in f[2:] if x}
    if re.search(r"synap|neuron|axon|dendrit|neurotransmit|neurogen|nervous system|brain|cortex|glutamat|gaba", f[0], re.I) and 100 <= len(g) <= 2500: pool[f[0][:70]] = g
for l in open(f"{HERE}/../data/enrichr/MGI_Mammalian_Phenotype_Level_4_2024.txt").read().strip().split("\n"):
    f = l.split("\t"); g = {x.upper() for x in f[2:] if x}
    if re.search(r"nervous|neuron|brain|cortex|cortical|synap|axon|seizure|hippocamp|cerebell|behavior|dendrit|myelin", f[0], re.I) and 100 <= len(g) <= 2500: pool["MGI:" + f[0][:66]] = g
print("neuronal control sets:", len(pool), "median overlap with SFARI12:", round(np.median([len(g & s12) / len(g) for g in pool.values()]), 3))
rows = []
for f in sorted(os.listdir(f"{HERE}/results/de")):
    acc = f[:-4]; r = pd.read_csv(f"{HERE}/results/de/{f}", index_col=0); r = r[~r.index.duplicated()]
    for nm, g in pool.items():
        n = int(r.index.isin(g).sum())
        if n < 100: continue
        t = analysis.set_test(r, g, rng, "signed")
        if t: rows.append(dict(acc=acc, control_set=nm, n_genes=t["n_genes"], effect_z=t["effect_z"]))
    print(acc, flush=True)
pd.DataFrame(rows).to_csv(f"{HERE}/results/neuronal_controls_signed.csv", index=False)
