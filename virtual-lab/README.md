# vlab: a virtual bioinformatics lab

A small, auditable pipeline of specialist "lab member" agents that runs a complete, reproducible
computational study from a single YAML file and writes a report with built-in limitations.

```bash
pip install -r requirements.txt
python -m vlab studies/microplastics_asd_prenatal.yaml          # full run (~2.5 min, downloads ~115 MB once into data/)
python -m vlab studies/microplastics_asd_prenatal.yaml --quick  # smoke test (~1 min)
pytest -q tests
```

Outputs land in `results/<study_id>/`: `report.md`, `tables/*.csv`, `figures/*.png`, `provenance.json`
(dataset URLs, retrieval dates, SHA-256, git commit, seed, per-agent status/timing).

## Lab roster (`vlab/agents/`)

| Agent | Job | Data source |
|---|---|---|
| Geneticist | Autism candidate genes, SFARI score 1-3 + syndromic | SFARI Gene |
| Developmental Biologist | Prenatal vs postnatal cortical expression | BrainSpan (Allen Institute) |
| Toxicologist | Chemical/particle -> gene interactions, direction of effect | CTD |
| Statistician | Overlap vs **size-matched random-chemical null**, BH-FDR | - |
| Prioritizer | Transparent rule-based tiers A/B/C | - |
| Systems Biologist | Pathways (g:Profiler) + PPI (STRING), calibrated by permutation | g:Profiler, STRING |
| Librarian | Literature yield and per-gene co-mention gaps | PubMed E-utilities |
| Reporter | Figures + report incl. mandatory guardrails | - |

Core agents (first five) abort the run on failure; external-service agents degrade gracefully and
record a WARNING in the report.

## Design principles
1. **Study-bias calibration is primary.** CTD over-represents well-studied genes; plain hypergeometric
   p-values are shown only to illustrate the inflation.
2. **Circularity checks.** Pathway/PPI tests compare candidates to other exposure-evidenced autism genes, not to the genome.
3. **Everything is a hypothesis.** The report states what the data cannot show.
4. **Reproducible.** Fixed seed, pinned data hashes, config-driven.

## Adding a study
Copy `studies/microplastics_asd_prenatal.yaml`, change exposure panels (names must match CTD chemicals),
thresholds or queries. New data sources = new module in `vlab/agents/` exposing `NAME`, `ROLE`, `run(study)`,
then add it to `AGENTS` in `vlab/pipeline.py`.

## Roadmap
- Placenta expression and trophoblast layer (HPA / GEO placenta cohorts), maternal-fetal transfer
- Single-cell fetal cortex cell-type resolution (e.g., developing human cortex atlases)
- Human GWAS/rare-variant layers (Mendelian randomization candidates)
- ABA module. This build reads "ABA" as the Allen Brain Atlas data lineage (BrainSpan). If you meant
  Applied Behavior Analysis, a behavioural-data analysis agent (session data, single-case designs) can be added as a second module.
