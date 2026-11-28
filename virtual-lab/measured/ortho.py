"""Orthology to human: MGI HOM table (symbol / Entrez keyed, one-to-one classes) and g:Profiler (Ensembl IDs)."""
import json, os, requests, pandas as pd
DATA = os.path.join(os.path.dirname(__file__), "..", "data"); os.makedirs(DATA, exist_ok=True)
_HOM = None
def _hom():
    global _HOM
    if _HOM is None:
        p = os.path.join(DATA, "HOM_AllOrganism.rpt")
        if not os.path.exists(p):
            open(p, "wb").write(requests.get("https://www.informatics.jax.org/downloads/reports/HOM_AllOrganism.rpt", timeout=300).content)
        d = pd.read_csv(p, sep="\t", usecols=["DB Class Key", "Common Organism Name", "Symbol", "EntrezGene ID"], dtype=str)
        _HOM = d[d["Common Organism Name"].isin(["human", "mouse, laboratory", "rat"])]
    return _HOM
def hom_map(species, key="Symbol"):
    """species in {'mouse','rat'} -> dict(key value -> human SYMBOL), one-to-one classes only."""
    d = _hom(); name = {"mouse": "mouse, laboratory", "rat": "rat"}[species]
    h = d[d["Common Organism Name"] == "human"].groupby("DB Class Key").Symbol.agg(list)
    s = d[d["Common Organism Name"] == name].groupby("DB Class Key")[key].agg(list)
    j = pd.concat([h.rename("h"), s.rename("s")], axis=1).dropna()
    j = j[(j.h.map(len) == 1) & (j.s.map(len) == 1)]
    return {s[0]: h[0].upper() for h, s in zip(j.h, j.s)}
def orth_ensembl(ids, organism):
    """Ensembl gene IDs (mouse/rat) -> human symbol via g:Profiler, one-to-one only. Cached."""
    cp = os.path.join(DATA, f"orth_{organism}.json"); cache = json.load(open(cp)) if os.path.exists(cp) else {}
    todo = [i for i in dict.fromkeys(ids) if i not in cache]
    for k in range(0, len(todo), 1500):
        ch = todo[k:k+1500]
        r = requests.post("https://biit.cs.ut.ee/gprofiler/api/orth/orth/", json={"organism": organism, "target": "hsapiens", "query": ch}, timeout=300).json()["result"]
        for x in r: cache[x["incoming"]] = x["name"].upper() if (x.get("n_result") == 1 and x.get("name") not in (None, "None")) else None
        for i in ch: cache.setdefault(i, None)
    json.dump(cache, open(cp, "w")); return {i: cache[i] for i in ids}
def enst_to_symbol(ids):
    cp = os.path.join(DATA, "enst_symbol.json"); cache = json.load(open(cp)) if os.path.exists(cp) else {}
    todo = [i for i in dict.fromkeys(ids) if i not in cache]
    for k in range(0, len(todo), 2000):
        ch = todo[k:k+2000]
        r = requests.post("https://biit.cs.ut.ee/gprofiler/api/convert/convert/", json={"organism": "hsapiens", "target": "HGNC", "query": ch}, timeout=300).json()["result"]
        for x in r: cache[x["incoming"]] = x["name"].upper() if x.get("name") not in (None, "None") else None
        for i in ch: cache.setdefault(i, None)
    json.dump(cache, open(cp, "w")); return {i: cache[i] for i in ids}
