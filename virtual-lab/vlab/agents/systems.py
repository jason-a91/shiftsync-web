"""Systems biologist: pathway enrichment (g:Profiler, study-specific background) and PPI network (STRING)."""
import numpy as np
import pandas as pd

from ..core import http
from ..stats import empirical_p

NAME = "Systems Biologist"
ROLE = "Finds pathways and protein-network structure shared by the prioritized genes."
GPROF = "https://biit.cs.ut.ee/gprofiler/api/gost/profile/"
STRING = "https://string-db.org/api/json"


def run(study):
    cfg = study.config["systems"]
    pr = study.state["priority"]
    genes = pr[pr.tier.isin(["A", "B"])].gene.tolist()
    study.state["network_genes"] = genes
    if len(genes) < 3:
        study.note("Systems: fewer than 3 tier A/B genes; skipped.")
        return
    # Background = every SFARI gene with exposure evidence. Using the whole genome would make
    # "nervous system development" trivially significant, because all candidates are autism genes.
    background = sorted(pr.gene)
    try:
        r = http("POST", GPROF, json={
            "organism": "hsapiens", "query": genes, "sources": ["GO:BP", "REAC", "KEGG", "WP", "HP"],
            "user_threshold": 0.05, "significance_threshold_method": "g_SCS", "background": background,
            "domain_scope": "custom", "no_evidences": True}).json()
        res = pd.DataFrame(r.get("result", []))
        if len(res):
            res = res[["source", "native", "name", "p_value", "term_size", "intersection_size"]]
            res = res.sort_values("p_value").reset_index(drop=True)
        study.save_table(res, "pathway_enrichment")
        study.state["pathways"] = res
        study.note(f"g:Profiler: {len(res)} significant terms (g:SCS<0.05, background = {len(background)} exposure-evidenced SFARI genes)")
    except Exception as e:  # noqa: BLE001 - external service; degrade gracefully
        study.state["pathways"] = pd.DataFrame()
        study.note(f"WARNING: g:Profiler step failed: {e}")
    try:
        form_all = {"identifiers": "\r".join(background), "species": 9606,
                    "required_score": cfg["string_min_score"], "caller_identity": "vlab"}
        edges = pd.DataFrame(http("POST", f"{STRING}/network", data=form_all).json())
        edges = edges.drop_duplicates(subset=["preferredName_A", "preferredName_B"]) if len(edges) else edges
        pairs = {frozenset(p) for p in zip(edges.preferredName_A, edges.preferredName_B)} if len(edges) else set()
        top = genes[: cfg["max_network_genes"]]
        obs = sum(1 for p in pairs if p <= set(top))
        rng = np.random.default_rng(study.seed)
        bg = np.array(background, dtype=object)
        null = np.array([sum(1 for p in pairs if p <= set(rng.choice(bg, len(top), replace=False)))
                         for _ in range(500)])
        deg = pd.concat([edges.preferredName_A, edges.preferredName_B]).value_counts() if len(edges) else pd.Series(dtype=int)
        deg = deg[deg.index.isin(top)]
        study.state["ppi"] = {"genes": len(top), "edges": obs, "null_mean": float(null.mean()),
                              "empirical_p": empirical_p(obs, null), "hubs": deg.head(10).to_dict()}
        study.save_table(deg.rename_axis("gene").reset_index(name="degree"), "network_degree")
        study.note(f"STRING (score>={cfg['string_min_score']}): {obs} edges among {len(top)} tier A/B genes vs "
                   f"{null.mean():.1f} in random same-size subsets of exposed SFARI genes (empirical p={empirical_p(obs, null):.3g})")
    except Exception as e:  # noqa: BLE001
        study.state["ppi"] = None
        study.note(f"WARNING: STRING step failed: {e}")
