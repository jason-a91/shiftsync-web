# Clarifications and deviations (logged before any results were computed)

| When | Item | Decision | Reason |
|---|---|---|---|
| 2026-11-28, pre-analysis | GSE256038 has two particle sizes | Primary = 50 nm, highest dose (D vs A); 500 nm = sensitivity | Protocol said "one primary contrast per series" but did not break this tie |
| pre-analysis | GSE217951 has BPF and BPS, no BPA | Primary = BPF; BPS = sensitivity | BPF structurally closest to BPA |
| pre-analysis | GSE274212 has four phthalates + mixture | Primary = 4-phthalate mixture vs vehicle; single phthalates = sensitivity | Mixture is the most realistic co-exposure |
| pre-analysis | GSE217210 has primary syncytiotrophoblasts and a cell line | Primary = primary syncytiotrophoblasts, highest dose (180 uM) vs DMSO, sex as covariate | Primary tissue closer to placenta |
| pre-analysis | GSE120224 has one sample per condition per differentiation stage | Treated as a paired design (stage as covariate); flagged as pseudo-replicated | Only available structure |
| pre-analysis | GSE295898 provides only mouse Ensembl IDs without counts-level symbol mapping used elsewhere; secondary status | Dropped from analysis | Secondary dataset; orthology route differs |
| pre-analysis | GSE256038 provides only padj and fold-change, no expression | Expression-decile matching uses BrainSpan mean brain expression as a proxy | No expression values available |
| pre-analysis | GSE305223 has two batches (Control_1 with 0.1 mg/mL; Control_2 with 1 mg/mL) | Highest dose (1 mg/mL) compared only with its batch-matched Control_2 | Avoid batch confounding; discovered while loading, before any statistics |
| pre-analysis | GSE217210 loader initially included one cell-line DMSO sample | Restricted to primary syncytiotrophoblast samples by title | Loader bug caught by sample-count check (7 vs 6) |
| pre-analysis | GSE305223 supplementary workbooks contain only ~730 genes (author-filtered subset, not the transcriptome) | Series dropped | A rank-based test needs the full transcriptome; a pre-filtered gene list would bias it. Decided before any statistics |
| pre-analysis | Loader bug: duplicate-label reindex blow-up when mapping Ensembl IDs | Fixed (positional reorder) | Engineering fix; no analysis had been run |

## Post-hoc / exploratory analyses added AFTER seeing the confirmatory results (not in PROTOCOL.md)
| Analysis | Why added | Status |
|---|---|---|
| Control gene-set benchmark (GO/DisGeNET/MGI, ~85-119 sets per series, `controls.py`) | Per-series p-values swung between ~0 and ~1; needed to test whether the SFARI effect is specific | Exploratory |
| Same benchmark for the signed statistic (`MODE=signed`) | Directional "impeded genes" question | Exploratory |
| Neuronal control sets (GO/MGI nervous-system terms, 18-41 per series, `neuro_controls.py`) | SFARI genes are neuron-enriched; separate "autism-specific" from "neuronal" | Exploratory |
| Expression x gene-length matched null (`length_check.py`) | SFARI genes are ~1.8x longer (median exon length 6,971 vs 3,807 bp) | Exploratory |
| Symmetric p-value clipping in Stouffer (`[1/(B+1), 1-1/(B+1)]`) and direct effect-z Stouffer | The pre-specified implementation clipped asymmetrically (p=1 -> z=-7, p~0 -> z=+3.7), biasing pooled Z downward. Discovered after results | Reported alongside the pre-specified version; the pre-specified version remains the formal confirmatory result |
