"""Data Curator: inventory public GEO RNA-seq series for exposure x neural/prenatal contexts.
Writes measured/inventory.csv for manual curation (human review is required before analysis)."""
import re, sys, time
import pandas as pd, requests

E = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
PLASTIC = '(microplastic*[All Fields] OR nanoplastic*[All Fields] OR "polystyrene nanoparticle*"[All Fields] OR "polystyrene microplastic*"[All Fields] OR "polystyrene microsphere*"[All Fields])'
BPA = '(bisphenol*[All Fields] OR BPA[Title] OR phthalate*[All Fields] OR DEHP[All Fields] OR "diethylhexyl"[All Fields])'
CONTEXT = '(brain OR neural OR neuron* OR cortex OR cortical OR hippocamp* OR organoid* OR astrocyte* OR microglia OR "neural stem" OR prenatal OR gestation* OR placenta* OR trophoblast* OR fetal OR embryo*)'
QUERIES = {"plastic": f'{PLASTIC} AND "gse"[Entry Type] AND "Expression profiling by high throughput sequencing"[DataSet Type]',
           "bpa_phthalate": f'{BPA} AND {CONTEXT} AND "gse"[Entry Type] AND "Expression profiling by high throughput sequencing"[DataSet Type]'}

def get(path, **p):
    time.sleep(0.4)
    return requests.get(E + path, params=dict(p, retmode="json"), timeout=90).json()

rows = {}
for label, term in QUERIES.items():
    ids = get("esearch.fcgi", db="gds", term=term, retmax=300)["esearchresult"]["idlist"]
    for i in range(0, len(ids), 50):
        res = get("esummary.fcgi", db="gds", id=",".join(ids[i:i+50]))["result"]
        for k in ids[i:i+50]:
            d = res[k]
            if not d.get("accession", "").startswith("GSE"): continue
            rows[d["accession"]] = dict(accession=d["accession"], exposure_class=label, taxon=d.get("taxon"), n_samples=d.get("n_samples"),
                                        title=d.get("title"), summary=(d.get("summary") or "")[:400], pubmed=",".join(map(str, d.get("pubmedids", []))),
                                        ftp=d.get("ftplink"), pdat=d.get("pdat"))
df = pd.DataFrame(rows.values())
# context relevance flag from title+summary
txt = (df.title.fillna("") + " " + df.summary.fillna("")).str.lower()
df["neural_or_prenatal"] = txt.str.contains(r"brain|neural|neuron|cortex|cortical|hippocamp|organoid|astrocyte|microglia|prenatal|gestation|maternal|placenta|trophoblast|fetal|embryo|offspring|neurodevelop")
df = df[df.taxon.isin(["Homo sapiens", "Mus musculus", "Rattus norvegicus"])].sort_values(["exposure_class", "neural_or_prenatal"], ascending=[True, False])
df.to_csv("measured/inventory.csv", index=False)
print(df.groupby(["exposure_class", "neural_or_prenatal"]).size())
for r in df[df.neural_or_prenatal].itertuples():
    print(f"{r.accession} | {r.exposure_class[:5]} | {r.taxon[:5]} | n={r.n_samples} | {r.pdat} | {r.title[:110]}")
