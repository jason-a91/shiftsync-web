# Which prenatally-active autism genes could microplastic exposure plausibly disrupt?

_Generated 2026-11-28 by vlab f6a207dc · seed 20260101 · hypothesis-generating (database mining; no causal claim)_

**Question.** Among curated autism-associated genes (SFARI Gene) that are expressed in the developing human cortex, which are also reported to be targets (especially decreased expression/activity) of microplastic particles or of chemicals that leach from plastics (bisphenols, phthalates, styrene)?

## Headline

- No exposure panel shows more SFARI score 1-2 genes than expected from size-matched random chemicals at FDR<0.05. Raw enrichment vs. the genome background is best explained by study bias.
- 42 tier-A, 57 tier-B (direct microplastic evidence) and 1117 tier-C (plastic-additive evidence only) SFARI genes, of 1216 with any exposure evidence. Tiers are rule-based (see Methods), not statistical.
- PubMed: 528 records pair microplastics/nanoplastics with neurodevelopment/prenatal/placenta terms, of which 19 mention autism. Titles are listed in section 4; they have not been manually curated, so treat counts as search yield, not evidence strength.

## Lab roster

| agent | role | status | seconds |
|---|---|---|---|
| Geneticist | Curates autism candidate genes (SFARI Gene scores 1-3, syndromic flag) as the target gene set. | ok | 0 |
| Developmental Biologist | Uses BrainSpan RNA-seq (8-37 pcw to adulthood) to decide which genes are active prenatally in cortex. | ok | 3.8 |
| Toxicologist | Maps microplastic particles and plastic additives/monomers to genes using curated CTD chemical-gene interactions. | ok | 8.2 |
| Statistician | Tests gene-set overlap against size-matched random-chemical nulls (study-bias aware) with FDR control. | ok | 83.6 |
| Prioritizer | Integrates genetic, developmental and exposure evidence into ranked, rule-based candidate tiers. | ok | 2.1 |
| Systems Biologist | Finds pathways and protein-network structure shared by the prioritized genes. | ok | 38.3 |
| Librarian | Counts and lists published studies on microplastics + neurodevelopment, and per-gene co-mentions. | ok | 39.1 |

## Methods (auto-generated)

1. **Target genes**: SFARI Gene; tiers = score 1, score 1-2 (primary), all scored/syndromic.
2. **Exposure genes**: CTD curated chemical-gene interactions (human, mouse, rat; rodent genes mapped by upper-cased symbol) for two panels: direct plastic particles and plastic additives/monomers.
3. **Prenatal relevance**: BrainSpan cortical RNA-seq; donor-level means per stage; prenatally expressed = mean prenatal RPKM >= 1.0.
4. **Statistics**: universe = BrainSpan genes with any CTD annotation. For each panel, every chemical is swapped for a random CTD chemical of similar gene-set size (2000 draws); empirical one-sided p on the autism-gene fraction; BH-FDR across tests. Hypergeometric p vs the genome background is shown only to illustrate how much study bias inflates it.
5. **Tiers**: A = SFARI<=2, prenatally expressed, direct-particle (microplastic/polymer) evidence, decreased expression/activity reported, >=3 chemicals, and not chemically promiscuous (<90th percentile). B = SFARI<=2, prenatally expressed, direct-particle evidence. C = additive/monomer (leachate) evidence only. `priority_score` ranks within tier.

## 1. Is the overlap more than study bias predicts?

| panel | universe | panel_genes | asd_hits | obs_fraction | baseline_fraction | fold_vs_baseline | null_mean | fold_vs_null | hypergeom_p | empirical_p | fdr_q |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Plastic additives/monomers | all_brain_genes | 16854 | 897 | 0.0532 | 0.0454 | 1.17 | 0.0548 | 0.97 | 3.77e-47 | 0.85 | 0.982 |
| Direct plastic particles | all_brain_genes | 2394 | 143 | 0.0597 | 0.0454 | 1.32 | 0.0665 | 0.898 | 0.000313 | 0.748 | 0.982 |
| Plastic additives/monomers | prenatally_expressed | 10909 | 735 | 0.0674 | 0.0638 | 1.06 | 0.0677 | 0.996 | 4.94e-13 | 0.589 | 0.982 |
| Direct plastic particles | prenatally_expressed | 1365 | 99 | 0.0725 | 0.0638 | 1.14 | 0.0746 | 0.973 | 0.0899 | 0.545 | 0.982 |

![null](figures/null_distributions.png)

### Per chemical (SFARI 1-2, all brain genes)

| panel | chemical | panel_genes | asd_hits | fold_vs_baseline | fold_vs_null | empirical_p | fdr_q |
|---|---|---|---|---|---|---|---|
| additives_monomers | nonylphenol | 301 | 32 | 2.34 | 1.59 | 0.0579 | 0.843 |
| additives_monomers | butylbenzyl phthalate | 4338 | 354 | 1.8 | 1.23 | 0.0919 | 0.843 |
| additives_monomers | Diethylhexyl Phthalate | 6978 | 464 | 1.47 | 1.09 | 0.13 | 0.843 |
| additives_monomers | tetrabromobisphenol A | 1724 | 131 | 1.67 | 1.2 | 0.161 | 0.843 |
| additives_monomers | Styrene | 89 | 8 | 1.98 | 1.25 | 0.285 | 0.843 |
| additives_monomers | mono-(2-ethylhexyl)phthalate | 2803 | 192 | 1.51 | 1.07 | 0.333 | 0.843 |
| additives_monomers | bisphenol S | 11091 | 684 | 1.36 | 1.03 | 0.336 | 0.843 |
| direct_particles | Polyethylene | 132 | 10 | 1.67 | 1.09 | 0.412 | 0.901 |
| additives_monomers | Dibutyl Phthalate | 4816 | 318 | 1.46 | 1.01 | 0.412 | 0.901 |
| additives_monomers | diethyl phthalate | 773 | 44 | 1.25 | 0.914 | 0.549 | 0.901 |
| additives_monomers | bisphenol F | 7277 | 427 | 1.29 | 0.973 | 0.602 | 0.901 |
| direct_particles | Polyvinyl Chloride | 51 | 3 | 1.3 | 0.888 | 0.643 | 0.901 |
| additives_monomers | diisononyl phthalate | 799 | 47 | 1.3 | 0.894 | 0.65 | 0.901 |
| direct_particles | Polystyrenes | 2227 | 131 | 1.3 | 0.88 | 0.688 | 0.901 |
| direct_particles | Microplastics | 2284 | 137 | 1.32 | 0.87 | 0.722 | 0.901 |
| additives_monomers | bisphenol A | 16224 | 889 | 1.21 | 0.912 | 0.922 | 0.98 |
| direct_particles | Polypropylenes | 39 | 0 | 0 | 0 | 1 | 1 |

## 2. Prioritized genes (tier A/B, top 30)

| gene | sfari_score | syndromic | peak_stage | prenatal_log2fc_vs_postnatal | n_direct_chems | n_additive_chems | n_decrease_rows | human_evidence | promiscuity_pct | lit_cooccurrence_count | priority_score | tier |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| FOXG1 | 1 | 1 | early_prenatal | 2.22 | 1 | 4 | 3 | True | 80.4 | 0 | 8 | A |
| MED13L | 1 | 1 | early_prenatal | 1.4 | 2 | 4 | 4 | True | 88.2 | 0 | 8 | A |
| RORB | 1 | 1 | early_prenatal | 0.218 | 2 | 5 | 3 | True | 74.1 | 0 | 7.75 | A |
| NLGN3 | 1 | 0 | late_prenatal | 0.192 | 2 | 7 | 7 | True | 79.9 | 1 | 7.5 | A |
| PCDH19 | 1 | 1 | mid_prenatal | 0.316 | 2 | 4 | 6 | True | 76.8 | 0 | 7.5 | A |
| DMPK | 1 | 1 | late_prenatal | 0.461 | 2 | 5 | 3 | False | 82.7 | 0 | 7.25 | A |
| NLGN2 | 1 | 0 | late_prenatal | 0.396 | 2 | 5 | 5 | True | 62.6 | 0 | 7.25 | A |
| NRXN3 | 1 | 0 | postnatal | -1.89 | 1 | 5 | 5 | True | 89.5 | 0 | 7.25 | A |
| CHD1 | 2 | 1 | early_prenatal | 0.876 | 2 | 4 | 5 | True | 83.9 | 0 | 7 | A |
| CNTNAP2 | 2 | 1 | early_prenatal | -0.00883 | 2 | 9 | 5 | True | 84.3 | 1 | 7 | A |
| GPC4 | 2 | 0 | early_prenatal | 1.03 | 2 | 6 | 12 | True | 87 | 1 | 7 | A |
| MAGEL2 | 1 | 1 | early_prenatal | -0.0473 | 2 | 2 | 2 | True | 57 | 0 | 7 | A |
| SMARCA1 | 1 | 0 | early_prenatal | 0.792 | 2 | 1 | 1 | True | 80.4 | 0 | 6.75 | A |
| SRSF11 | 2 | 0 | early_prenatal | 0.594 | 1 | 5 | 10 | True | 89.5 | 0 | 6.75 | A |
| CEP290 | 2 | 1 | early_prenatal | 0.467 | 2 | 4 | 2 | True | 74.1 | 0 | 6.5 | A |
| HIVEP3 | 2 | 0 | mid_prenatal | 0.11 | 2 | 6 | 2 | True | 89 |  | 6.5 | A |
| NCKAP5 | 2 | 0 | early_prenatal | 1.13 | 2 | 4 | 4 | True | 80.4 |  | 6.5 | A |
| PLXNA4 | 2 | 0 | mid_prenatal | 0.571 | 2 | 4 | 5 | True | 77.9 |  | 6.5 | A |
| VIL1 | 2 | 0 | early_prenatal | 0.544 | 2 | 4 | 4 | True | 87.3 |  | 6.5 | A |
| CECR2 | 2 | 0 | early_prenatal | 0.951 | 2 | 3 | 4 | True | 73.6 |  | 6.25 | A |
| KCNC1 | 2 | 0 | postnatal | -0.524 | 2 | 5 | 8 | True | 72.4 |  | 6.25 | A |
| KIRREL3 | 2 | 0 | postnatal | -0.35 | 2 | 5 | 7 | True | 80.9 |  | 6.25 | A |
| MYO16 | 2 | 0 | mid_prenatal | 0.618 | 2 | 3 | 2 | True | 70.6 |  | 6.25 | A |
| UNC13A | 2 | 1 | postnatal | -1.37 | 2 | 3 | 3 | True | 74.1 |  | 6.25 | A |
| AMT | 2 | 0 | late_prenatal | -0.291 | 2 | 4 | 5 | True | 72.4 |  | 6 | A |
| CCDC88C | 2 | 0 | early_prenatal | 0.996 | 2 | 2 | 2 | True | 83.9 |  | 6 | A |
| DIXDC1 | 2 | 0 | early_prenatal | 0.297 | 1 | 4 | 6 | True | 83.1 |  | 6 | A |
| LRRC4 | 2 | 0 | postnatal | -0.286 | 2 | 4 | 7 | True | 70 |  | 6 | A |
| MEGF11 | 2 | 0 | early_prenatal | 0.191 | 2 | 4 | 5 | True | 67.3 |  | 6 | A |
| PLXNA3 | 2 | 0 | mid_prenatal | 1.79 | 2 | 2 | 5 | True | 77.4 |  | 6 | A |

`promiscuity_pct` = percentile of how many distinct CTD chemicals hit the gene; values >= 90 suggest a generic stress-response gene rather than a specific vulnerability.

![heatmap](figures/gene_chemical_heatmap.png)

![trajectories](figures/prenatal_trajectories.png)

## 3. Shared biology

STRING (score >= 700): 77 interactions among the 99 tier A/B genes vs 28.8 expected in random same-size subsets of exposure-evidenced SFARI genes (empirical p = 0.002). Most-connected: CTNNB1 (86), BRD4 (77), EP300 (70), DLG4 (63), MTOR (40), PRKCA (39), MAPK3 (38), NLGN3 (28), GNAI1 (27), SMAD4 (25). Caution: well-studied hub genes also accumulate more chemical-interaction records, so this connectivity signal is partly expected from study bias and is not specific evidence of a shared mechanism.

Pathway terms below are tier A/B versus all other exposure-evidenced SFARI genes (so generic neurodevelopment terms are not expected to appear by construction).

| source | native | name | p_value | term_size | intersection_size |
|---|---|---|---|---|---|
| GO:BP | GO:0043534 | blood vessel endothelial cell migration | 0.00957 | 18 | 10 |

## 4. What the literature already says

| pmid | date | journal | title |
|---|---|---|---|
| 43102686 | 2026 Nov 27 | Mol Biol Rep | Microplastic-induced female reproductive toxicity: involvement of oxidative stress, inflammation, and gut dysbiosis |
| 43098500 | 2026 Nov 26 | Food Chem Toxicol | Gestational PET-NP exposure induces placental injury and fetal growth restriction with a PPARα-associated transcriptional response |
| 43083618 | 2026 Nov 16 | Toxics | Polystyrene Nanoplastics and Lead Co-Exposure: A Hypothesis-Driven Framework for Trophoblast Injury at the Maternal-Fetal Interface |
| 43083265 | 2026 Nov 1 | J Xenobiot | Plastic-Associated Pollutants and the Paternal Germline: From Reproductive Toxicity and Sperm Molecular Alterations to Potential Offspring Effects |
| 43081296 | 2026 Nov 19 | Pathophysiology | Micro/Nanoplastics and Plastic-Associated Chemicals as Candidate Developmental Neuroimmune Disruptors in Autism |
| 43079808 | 2026 Dec | Clin Exp Pharmacol Physiol | Polystyrene Micro- and Nanoplastic Particles Impair Placental Endothelial and Trophoblast Function In Vitro: Attenuation by Naringenin |
| 43074021 | 2026 Aug 29 | Part Fibre Toxicol | Multi-omics integration reveals human placental molecular signatures associated with microplastics exposure |
| 43072606 | 2026 Nov 23 | Reprod Toxicol | Gestational and lactational exposure to phthalates and nanoplastics triggers long-term prostate programming effects in adult rats |
| 43063752 | 2026 Nov 17 | J Hazard Mater | Microplastics, endocrine disruption, and hormone-responsive cancers |
| 43051440 | 2026 Nov 18 | Environ Pollut | Integrated Multi-omics Reveals Neuroimmune-Microbiota Perturbations Underlying Synergistic Neurodevelopmental Toxicity of Environmentally Relevant Co-exposure to Aged Microplastics and Hexavalent Chromium |
| 43045811 | 2026 Nov 15 | Commun Biol | Maternal polystyrene nanoplastics exposure compromises ovarian reserve by disrupting oocyte adhesion and granulosa cell homeostasis |
| 43044184 | 2026 Nov 17 | Ecotoxicol Environ Saf | Placental microplastic exposure and neonatal cardiovascular biomarkers: Evidence from umbilical cord blood using advanced mixture modeling |
| 43041720 | 2026 | Front Endocrinol (Lausanne) | Integrating paternal preconception health and sperm molecular biology into proportionate clinical counseling |
| 43040859 | 2026 Nov 16 | Toxicol Mech Methods | Protein coronas and micro/nanoplastic bioeffects: Distinguishing formation, functional change and mechanistic attribution |
| 43029143 | 2026 Oct 23 | Molecules | Beyond Polymer Identity: Biological and Health Implications of Polyvinyl Chloride Micro- and Nanoplastics |
| 43026921 | 2026 Oct 22 | Biology (Basel) | Regional Organization of Vacuolar Profiles in the Term Syncytiotrophoblast: A Pilot Ultrastructural Study of a Single Sampling Site in Uncomplicated Pregnancies |
| 43014219 | 2026 Nov 1 | Ecotoxicol Environ Saf | Polystyrene nanoplastics exposure impairs human trophoblast cell functions and induces miscarriage via activating circRHOBTB3/miR-135a/EGR1 axis |
| 43014180 | 2026 Nov 1 | J Hazard Mater | Particle type- and morphology-associated neurotoxicity of microplastics and nanoplastics via divergent PPARγ modulation in zebrafish |
| 42967219 | 2026 Nov 1 | Adv Sci (Weinh) | Early-Life Polyethylene Microplastic Exposure Exacerbates ADHD-Like Behaviors in Mice via PI3K/AKT1/Nrf2 Signaling: Evidence From the Pilot Cohort and Multi-Omics Analyses |
| 42961733 | 2026 Oct 30 | Environ Sci Pollut Res Int | Microplastics and human health: exposure pathways, toxicological evidence and mitigation strategies |
| 42946067 | 2026 Dec | Reprod Toxicol | Microplastic-induced female reproductive toxicity: Mechanisms and potential protective interventions |
| 42945801 | 2026 Nov 26 | Biochem Biophys Res Commun | Bisfenol A, bisfenol F e DEHP remodel the transcriptome of a human 3D placenta model |
| 42903707 | 2026 Oct 16 | Environ Health (Wash) | Human Exposure to Micro- and Nanoplastics: Trans-Barrier Transport, Tissue Accumulation, and Health Risks |
| 42893446 | 2026 Dec | Toxicol Ind Health | Prenatal microplastic exposure-induced testicular developmental toxicity and its long-term hazards in male rat offspring |
| 42887872 | 2026 Oct 17 | J Nutr | Dietary Components as Promising Candidates for Mitigating Microplastic and Nanoplastic-Associated Metabolic Dysfunctions |

Of 40 top genes checked, 31 have **no** PubMed record linking them to autism/neurodevelopment and plastic chemicals: FOXG1, MED13L, DHCR7, EP300, MEF2C, GNAI1, ANKRD11, RORB, CTNNB1, PCDH19, DLG4, NRXN3, HIVEP2, DMPK, NLGN2, NOTCH1, SERPINE1, ANK3, MCM4, THBS1, CHD1, MAGEL2, SMARCA1, SRSF11, CNR1, ADORA2A, SLC7A5, DPP4, CEP290, MAPK3, PER2. These are the least-explored leads.

## Limitations and interpretation guardrails (read before citing)

- **Association, not causation.** CTD curates reported interactions, often in vitro, at high doses, in cell lines or adult animals; presence of an edge does not mean exposure at realistic prenatal doses alters the gene.
- **Microplastic-specific data are sparse and heterogeneous**; many 'direct particle' edges come from a few nanoplastic omics screens. Additive/monomer data (bisphenols, phthalates) are far richer and may reflect leachates, not particles.
- **Study bias** (well-studied genes get more edges) is addressed by the size-matched null but not eliminated; promiscuity is reported per gene.
- **Autism-gene sets are not exposure-susceptibility sets.** SFARI genes come largely from de novo variant studies; non-genetic mechanisms (e.g., placental, maternal immune, epigenetic) are not captured.
- **Placenta, maternal-fetal transfer and dose** are not modeled here. Species mapping is by symbol only.
- **Hypotheses only.** Validate in placenta/cord-blood cohorts, iPSC-derived cortical organoids, or rodent prenatal exposure models before any health claim.

## Provenance

| dataset | retrieved_utc | sha256 |
|---|---|---|
| sfari_gene | 2026-11-28T08:59:55+00:00 | 8d8325117bfc |
| brainspan_genes | 2026-11-28T09:00:00+00:00 | c0e7293bcffd |
| ctd_chem_gene_ixns | 2026-11-28T08:59:57+00:00 | 032f1b6fc674 |

Notes:

- SFARI Gene: 1315 genes; score1=247; score<=2=968; syndromic=313
- BrainSpan: 47807 genes; cortical samples used=362; donors per stage={'early_prenatal': 5, 'mid_prenatal': 11, 'late_prenatal': 4, 'postnatal': 22}; prenatal-expressed genes (RPKM>=1.0)=16063
- CTD: 14230 chemicals with gene data; panel interaction rows=162084; panels={'direct_particles': 5, 'additives_monomers': 12} chemicals resolved
- Overlap tests: 12 panel tests, 0 with FDR<0.05 vs size-matched null; 0/102 per-chemical tests FDR<0.05
- Prioritized 1216 SFARI genes with exposure evidence: tier A=42, B=57, C=1117; 56 of A/B flagged as chemically promiscuous
- g:Profiler: 1 significant terms (g:SCS<0.05, background = 1216 exposure-evidenced SFARI genes)
- STRING (score>=700): 77 edges among 99 tier A/B genes vs 28.8 in random same-size subsets of exposed SFARI genes (empirical p=0.002)
- PubMed: 528 records match the direct microplastic x neurodevelopment query; 19 mention autism
- PubMed gene co-mention checks: 40 genes queried, 31 with zero co-mentions (unexplored)
