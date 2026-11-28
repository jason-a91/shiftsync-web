# Pre-specified analysis protocol: measured-expression study (Option B)

_Written 2026-11-28, **before any expression data were analysed.** Dataset selection used only GEO metadata
(titles, sample annotations, file availability), never results. Any later deviation must be logged in
`DEVIATIONS.md` with the reason. This is an internal, time-stamped plan (not a registry entry); consider OSF registration before submission._

## Question
Are autism-risk genes (SFARI Gene) more strongly perturbed than comparable genes in **measured** gene expression
after (a) micro/nanoplastic exposure and (b) BPA/phthalate exposure, in neural, placental or embryonic contexts?

## Dataset inclusion (fixed)
Public GEO RNA-seq; human/mouse/rat; exposure vs vehicle/untreated; neural, placental or embryonic/prenatal-exposure context;
≥2 independent samples per arm; expression values or DE statistics available.
**Excluded a priori:** one sample per condition (GSE229073, GSE140298: sexes are not replicates), wrong exposure
(GSE266400 is 10-HDA), non-neural/non-prenatal tissues (liver, heart, lung, gonad, gut), single-nucleus data (GSE298627),
epigenomic-only series (GSE218690).

| Class | Series | System | Data |
|---|---|---|---|
| Plastic | GSE256038 | rat fetal NSC-derived astrocytes, PS 50/500 nm | authors' DE tables |
| Plastic | GSE276033 | mouse placenta, PS-NP | per-sample |
| Plastic | GSE264018 | mouse brain, PS-NP | per-sample FPKM |
| Plastic | GSE243612 | rat primary microglia, PS-NP vs dye control | counts |
| Plastic (secondary) | GSE295898 | mouse GnRH neuron line, PS-NP | TPM |
| Plastic (secondary) | GSE305223 | mouse 4-cell embryos, nanoplastics | per-sample xlsx |
| BPA/phthalate | GSE266401 | mouse fetal cortex GD15.5, prenatal BPA | counts |
| BPA/phthalate | GSE141322 | mouse placenta E12.5, BPA/BPS | TPM |
| BPA/phthalate | GSE249012 | mouse adult PFC after prenatal BPA | per-sample |
| BPA/phthalate | GSE102849 | mouse adult brain, gestational/lactational BPA | counts |
| BPA/phthalate | GSE120224 | mESC neural differentiation, BPA/BPF/BPS | per-sample FPKM |
| BPA/phthalate | GSE274212 | human neurospheres, short-chain phthalates | counts |
| BPA/phthalate | GSE217210 | human primary syncytiotrophoblast, MEHP | per-sample abundance |
| BPA/phthalate | GSE217951 | SH-SY5Y neuronal cells, BPF/BPS | authors' DE tables |

One **primary contrast per series** (highest dose vs control; BPA preferred over analogues; males+females pooled with sex
as covariate where available). Other contrasts are sensitivity analyses only.

## Per-dataset processing
- Counts available: DESeq2 (pydeseq2), Wald statistic per gene. TPM/FPKM only: log2(x+1), Welch t-statistic.
  Authors' DE tables only: signed statistic from provided log2FC/p (sign × qnorm(1-p/2)).
- Genes with mean expression below a low-expression floor are dropped (counts: mean<5; TPM/FPKM: mean<0.5).
- Orthologs to human: MGI HOM_AllOrganism one-to-one only.

## Primary hypothesis tests (the only confirmatory tests)
Gene set: **SFARI score 1–2**, restricted to genes passing the expression filter.
Statistic: mean percentile rank of |statistic| in the set (AUC-type).
Null: 10,000 random gene sets of identical size **matched on mean-expression decile** (controls the fact that
highly expressed genes are easier to detect). Empirical one-sided p with +1 correction.
Meta-analysis within class: weighted Stouffer (weight = sqrt(total samples)), one primary contrast per series.
**Confirmatory family = 2 tests** (plastic class, BPA/phthalate class); Bonferroni α = 0.025.

## Secondary / exploratory (reported with BH-FDR, labelled exploratory)
- SFARI score 1 only; all SFARI; directional down-shift (signed statistic) for "impeded" genes.
- Restriction to BrainSpan prenatally expressed genes.
- Per-dataset results; leave-one-dataset-out; sensitivity to non-primary contrasts.
- Plastic vs BPA/phthalate difference in class z.

## Decision rules
- "Supported" only if a confirmatory test passes α AND leave-one-out does not remove it AND direction is consistent in ≥ 2/3 of series in that class.
- Null or heterogeneous results are reported in full; no series are dropped after analysis.
- Claims are limited to rank-level enrichment of autism-risk genes among perturbed genes. No claim of causation or of human risk.

## Known limitations declared in advance
Small n (many 2-4 per arm); mixed species, doses, particle sizes and tissues; matching ignores gene length; SFARI genes are
well-studied and brain-expressed; high-dose in vitro exposures; rodent-to-human orthology by symbol/one-to-one only; sex effects
under-powered; the mean-rank test cannot separate direct from secondary (stress-response) effects.
