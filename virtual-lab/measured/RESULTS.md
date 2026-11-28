# Measured-expression study: are autism-risk genes preferentially perturbed by microplastics or BPA/phthalates?

_Generated 2026-11-28 from public GEO RNA-seq (13 pre-specified series, 12 primary contrasts + 2 sensitivity). Analysis plan: `PROTOCOL.md` (committed before any analysis). All post-hoc additions: `DEVIATIONS.md`. Code: `loaders.py`, `analysis.py`, `meta.py`, `controls.py`, `neuro_controls.py`, `length_check.py`._

## Bottom line
1. **The pre-specified confirmatory hypothesis is NOT supported.** SFARI 1-2 genes are not consistently *more perturbed* (|statistic|) than expression-matched genes after microplastics (Z=0.23, p=0.41) or BPA/phthalates (Z=1.23, p=0.11; α=0.025).
2. **Results are extremely heterogeneous** (Cochran I² = 93% plastics, 91% BPA/phthalates). Pooled estimates are not meaningful.
3. **The confirmatory statistic is not specific.** In strongly responding datasets, 35-48% of arbitrary size-matched control gene sets also deviate (|z|>3); SFARI sits inside that spread. Expression-matched tests alone over-call.
4. **Exploratory lead (needs confirmation): a directional signal that survives controls.** Relative to expression-matched genes, SFARI 1-2 genes are *shifted down* after microplastics in 3 of 4 primary series and *shifted up* after BPA/phthalates in 5 of 8, more extremely than essentially every size-matched control set and more than neuronal-gene control sets, and after matching on expression *and* gene length. The directions **differ by exposure**, so this does not support a single "impeded gene" story.

## Series used
| Class | Series | System | Primary contrast | n | Result (SFARI 1-2, abs, expr-matched) |
|---|---|---|---|---|---|
| Plastic | GSE243612 | rat primary microglia | PS-NP vs dye control | 3v3 | z=+3.2 |
| Plastic | GSE256038 | rat fetal NSC-derived astrocytes | 50 nm, 100 ug/ml | 4v4 | z=+3.6 |
| Plastic | GSE264018 | mouse whole brain | PS-NP | 3v3 | z=-4.9 |
| Plastic | GSE276033 | mouse placenta | PS-NP 10 mg/L | 3v3 | z=+0.5 |
| BPA/phth | GSE102849 | mouse adult brain, gestational BPA | BPA diet | 4v4 | z=-2.5 |
| BPA/phth | GSE120224 | mESC neural differentiation | BPA (stage-paired) | 8v8 | z=+4.9 |
| BPA/phth | GSE141322 | mouse placenta E12.5 | BPA | 14v10 | z=+3.5 |
| BPA/phth | GSE217210 | human syncytiotrophoblast | 180 uM MEHP | 6v6 | z=-4.0 |
| BPA/phth | GSE217951 | human SH-SY5Y | BPF | 4v4 | z=-0.8 |
| BPA/phth | GSE249012 | mouse adult PFC, prenatal BPA | BPA | 6v6 | z=+4.2 |
| BPA/phth | GSE266401 | mouse fetal cortex GD15.5 (male) | prenatal BPA | 3v3 | z=-0.8 |
| BPA/phth | GSE274212 | human ReNcell neurospheres | 4-phthalate mix | 2v2 | z=+1.4 |

Sensitivity contrasts: GSE256038 500 nm, GSE217951 BPS. Dropped before analysis: GSE305223 (supplement is a ~730-gene filtered subset), GSE295898; excluded a priori: unreplicated, wrong exposure, non-neural tissues (see PROTOCOL/DEVIATIONS).

## 1. Confirmatory tests (pre-specified)
| Class | k | Z (pre-specified Stouffer) | p | LOO max p | series in expected direction |
|---|---|---|---|---|---|
| Microplastics | 4 | 0.23 | 0.41 | 0.97 | 3/4 |
| BPA/phthalates | 8 | 1.23 | 0.11 | 0.74 | 4/8 |

**Implementation caveat found after results:** the pre-specified p->z conversion clipped asymmetrically. With symmetric clipping the pooled results become plastics Z=1.82 (p=0.034, ns at α=0.025) and BPA/phthalates Z=2.44 (p=0.0073, nominally <0.025); with standardised effect sizes directly, plastics p=0.075 and BPA p=0.0013. **Under every variant the BPA/phthalate result fails the pre-specified decision rule** (leave-one-out p up to 0.22, only 4/8 series in the expected direction, I²=91%), and plastics never reach α. Formal conclusion: *not supported*.

![per-series](results/per_series_effects.png)

## 2. Why the confirmatory statistic cannot be trusted alone (control gene sets)
![specificity](results/specificity.png)
In GSE243612, GSE256038 and GSE276033 about a third to a half of random-ish size-matched gene sets (GO/DisGeNET/MGI) deviate as much as SFARI does; SFARI's specificity p-values there are 0.34, 0.21, 0.84. Only GSE249012 (adult mouse PFC after prenatal BPA) stands out specifically (p=0.012 uncorrected; not significant after correcting over 12 series). Pooled specificity across series: BPA/phthalates p=0.17, plastics shows SFARI *less* perturbed than controls.
A random-gene-set calibration check gave 5.0-6.2% false positives at α=0.05 (the test is calibrated for random sets, but not for structured gene sets).

## 3. Exploratory: signed shift (the "impeded genes" question)
Signed statistic = mean percentile rank of the signed DE statistic for SFARI 1-2 genes vs expression-matched genes (negative = shifted down).

| Series | Class | SFARI signed z (expr-matched) | z (expr + length matched) | p vs ~90 control sets | vs neuronal control sets |
|---|---|---|---|---|---|
| GSE243612 | plastic | -12.4 | -8.3 | 0.010 (min possible) | more down than all 24 (p=0.040) |
| GSE256038 | plastic | -12.5 | -8.3 | 0.011 (min) | more down than all 29 (p=0.033) |
| GSE276033 | plastic | -9.4 | -5.2 | 0.0095 (min) | more down than all 23 (p=0.042) |
| GSE264018 | plastic | +0.5 | +0.8 | n.s. | n.s. |
| GSE249012 | BPA | +15.9 | +8.7 | 0.012 (min) | more up than all 32 (p=0.030) |
| GSE217951 | BPA | +17.1 | +8.9 | 0.011 (min) | more up than all 28 (p=0.034) |
| GSE217210 | BPA | +4.5 | +4.0 | 0.011 (min) | more up than all 41 (p=0.024) |
| GSE274212 | BPA | +6.0 | +2.6 | 0.011 (min) | more up than all 30 (p=0.032) |
| GSE141322 | BPA | +6.6 | +4.7 | 0.025 | p=0.053 |
| GSE120224 | BPA | -8.8 | -6.8 | 0.012 (opposite direction) | more down than all (p=0.028) |
| GSE266401 | BPA | 0.0 | -2.6 | n.s. | n.s. |
| GSE102849 | BPA | -1.3 | +1.3 | n.s. | n.s. |
("min" = no control set was as extreme; p is limited by the number of control sets, so these are floor values, not precise.)

Neuronal control sets shift the same way but 3-5x less, so part of the effect is generic neuronal / cell-state change and part is SFARI-specific. Gene length is a real confounder (SFARI median exon length 6,971 vs 3,807 bp) and accounts for roughly a third to a half of the effect sizes (e.g., 17.1 to 8.9, -12.4 to -8.3), but not the direction.

**This analysis was designated exploratory in the protocol and parts of it were added after the confirmatory results.** It must not be presented as confirmed.

## What can and cannot be concluded
- **Can:** across 12 public datasets there is no consistent evidence that autism-risk genes are *more perturbed overall*; an exploratory, control-benchmarked directional pattern exists and is worth testing prospectively.
- **Cannot:** that microplastics impair autism genes (directions differ between plastics and BPA/phthalates; most signal comes from in vitro or adult tissue with 2-8 samples per arm); that any effect is causal or relevant at human exposures; that the shift reflects direct action on those genes rather than cell-state/composition change, normalization effects, or SFARI ascertainment.
- **Technical confounders not yet excluded:** cell-type composition, dispersion/library-composition effects on signed statistics, heterogeneous DE methods (DESeq2 Wald vs OLS t vs authors' p), species mapping, residual length/GC effects, sex effects.

## Suggested next steps
1. **Pre-register the directional hypothesis** (plastics: down; BPA/phthalates: up, SFARI 1-2, vs size- and neuronal-matched controls with length matching) and test it on datasets not used here (newly deposited, or generated).
2. Deconvolve cell-type composition and rerun signed tests within cell-type-resolved contrasts.
3. Replicate Carter & Blizard (2016) with their gene list and show how the control-set calibration changes CTD-style enrichments (Option A).
4. Wet-lab: qPCR/RNA-seq in prenatal-exposed cortical organoids or rodent fetal cortex with long SFARI genes (e.g., NRXN1, CNTNAP2) vs matched controls.
