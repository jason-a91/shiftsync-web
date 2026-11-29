# Research project options for publication

_2026-11-29. Based on two PubMed/Consensus search sweeps (about 35 queries) plus what our own analyses found. This is a prior-art screen, not a systematic search. "0 hits" means my queries found nothing; it does not prove nothing exists. Check bioRxiv/medRxiv, Embase and Google Scholar before committing to any option._

## Ranking at a glance
| # | Project | Novelty (my screen) | Effort | Main risk |
|---|---|---|---|---|
| 1 | **Long-gene vulnerability** to plastic/EDC exposure, with autism genes | Medium-high | Weeks, data in hand | Effect may be technical; still publishable as a calibrated null |
| 2 | **Pre-registered confirmation** of the directional SFARI shift + overlap with the human autism-cortex signature | Medium-high | 1-2 months | Small samples; may not replicate |
| 3 | **Methods paper**: study bias in CTD "selective targeting" claims | Medium-high | 1-2 months, CTD in hand | Contentious; needs airtight replication |
| 4 | **Systematic review + meta-analysis** of rodent perinatal micro/nanoplastic exposure and offspring social / autism-like behaviour | Medium | 2-4 months, no data access issues | Being scooped; heterogeneity |
| 5 | **Placenta-brain axis**: SFARI genes in plastic/EDC-exposed placenta | Medium | 1-2 months | Few placental datasets |
| 6 | Human cohort / clinic-based study | Depends | 12+ months | Ethics, exposure measurement, power |
| 7 | Mendelian randomization | Low | n/a | No valid genetic instruments for plastic chemicals |

## Option 1: Long-gene vulnerability (recommended)
**Idea.** Our results showed autism-risk genes are about 1.8x longer than other genes (median exon length 6,971 vs 3,807 bp) and that matching on length removed roughly a third to a half of the directional shift. Long genes are known to be selectively sensitive in some settings: topoisomerase inhibitors preferentially reduce expression of long, autism-linked genes (Nature 2013, PMID 23995680; also PNAS 2014, PMID 25404338). But the field also warns that apparent long-gene effects can vanish once baseline variability is controlled (Nat Commun 2018, PMID 30104565).
**Question.** Do microplastics, BPA and phthalates produce length-dependent expression shifts in neural/placental/embryonic systems, and do autism genes carry more of that shift than other long genes?
**Novelty evidence.** My exposure x long-gene x autism queries found only topoisomerase and MeCP2 papers; no paper on plastics, BPA or phthalates.
**Data.** Already assembled: 12 series (`virtual-lab/measured/`). Need proper human gene lengths (GENCODE) instead of my mouse-exon proxy.
**Plan.** Pre-register; model length-dependence per series with baseline-variance control (as in the 2018 critique); compare SFARI vs length-matched controls; report heterogeneity.
**Outcome either way is publishable:** a real length effect, or a calibrated demonstration that it is an artifact.

## Option 2: Pre-registered confirmation + autism-cortex signature
**Idea.** Test the exploratory finding (plastics: SFARI genes down; BPA/phthalates: up) on datasets we did not use, with the prediction written down first. Add a direct comparison with the human autism-cortex signature (Gandal 2022, *Nature*; its supplementary tables download from the publisher, about 59-88 MB; I have not yet opened them to confirm they contain full gene-level results).
**Held-out candidates (not used in the first pass):** GSE180054 (rat developing hippocampus, EDCs), GSE229546 (human neural progenitors, factorial design), GSE280174/GSE280176 (BPA, brain oligodendrocytes), GSE249016, plus any series deposited from now on.
**Prior art.** Pearson 2016 (chemicals that mimic autism transcription changes; no plastics); Zhou & Sun 2025 (organophosphate flame retardants vs autism cortex, GEO re-analysis); many BPA rodent studies (Thongkorn, Sukjamnong, Panjabud 2025).
**Gap.** No equivalent for micro/nanoplastics found.

## Option 3: Methods paper on study bias in CTD claims
**Idea.** Carter & Blizard 2016 (*Neurochem Int*) reported that autism genes are "selectively targeted" by pollutants; a 2024 dyslexia-gene paper (*BMC Psychiatry*, PMID 39020327) used the same design. My bias-aware null removed the apparent enrichment for plastic chemicals. A replication across disorders and all CTD chemicals could show how many "selective targeting" claims survive.
**Novelty evidence.** Queries for CTD enrichment + study/annotation bias found no critique (0 hits). Related: Suvorov 2020 (CTD gene "sensitivity" counts).
**Plan.** Replicate with the original gene lists, then rerun with size-matched and control-gene-set nulls.
**Risk.** Challenges established work; replication must be exact and fair.

## Option 4: Systematic review + meta-analysis (behaviour outcomes)
**Idea.** Pool rodent studies of maternal/perinatal micro/nanoplastic exposure and offspring social, repetitive and anxiety-like behaviour.
**Novelty evidence.** Existing meta-analyses cover oxidative damage (2024), fertility (2025), liver (2025), gut microbiome (2026), fish neurological effects (2025); none found for rodent neurodevelopmental behaviour. Roughly 26 candidate primary studies appeared in one query (some irrelevant). A 2025 systematic review (Fowler et al.) is endocrine-focused.
**Plan.** Register on PROSPERO, SYRCLE risk-of-bias, random-effects models. Natural link to behavioural science (ABA-relevant outcome measures).
**Risk.** The topic is moving fast; register early.

## Option 5: Placenta-brain axis
Prior art: phthalate placental transcriptome + placenta-brain genes (*Environ Sci Technol* 2024, PMID 39392919); BPA/BPS mouse placenta-brain axis (PNAS 2020). Open angle: SFARI-gene behaviour in plastic-exposed placenta, with length and control-set benchmarking. Few placental plastic datasets exist (e.g., GSE276033).

## Option 6: Human cohort / clinic study
Large cohorts already report phthalate/DEHP and autism-related outcomes (e.g., a 2026 *Med* paper on prenatal DEHP and early autism/ADHD symptoms). A clinic-based study would need human-research ethics approval, consent, validated exposure biomarkers (urinary metabolites) and large samples. Best approached through a university partner; not a first paper.

## Option 7: Mendelian randomization
Not recommended: no valid genetic instruments for phthalate, bisphenol or microplastic exposure; the only MR hit was for fine particulate air pollution.

## Suggested sequence
1. **Paper A: Options 1 + 2 combined** ("exposure transcriptomes, autism-risk genes and gene length: a pre-registered, control-benchmarked meta-analysis").
2. **Paper B: Option 4** in parallel (can run without data access; register on PROSPERO first).
3. **Paper C: Option 3** once the replication is secured.
Needs: a statistician reviewer, a toxicology/neuroscience co-author, and a bioRxiv/medRxiv prior-art check before any pre-registration.
