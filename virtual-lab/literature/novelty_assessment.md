# Novelty assessment: microplastics × prenatal autism-gene vulnerability

_Prepared 2026-11-28 from PubMed (E-utilities + PubMed MCP) and Consensus searches. This is a **prior-art
screen, not a systematic review.** It did not search bioRxiv/medRxiv, Embase, Scopus, Google Scholar or
full texts, and I read abstracts only. Verify every "not done" claim below against full texts and preprints
before writing a novelty statement._

## Bottom line
The broad idea (plastics/plastic chemicals ↔ autism, including via autism-risk genes) is **not novel** and the
field is moving fast (several relevant papers appeared in the last 3 months). Narrower angles look open but must be
confirmed. The strongest novelty is **methodological and data-driven**, not another curated-database overlap.

## Already published (do not claim as new)

| Topic | Key papers (PMID/DOI where known) | Why it matters to us |
|---|---|---|
| **CTD × autism genes, bias test per chemical** | Carter & Blizard 2016, *Neurochem Int* (PMID 27984170, 10.1016/j.neuint.2016.10.011): 206 AutDB genes vs ~1M CTD interactions; reports BPA, phthalates, flame retardants, etc. "biased" toward autism genes | **Same core design as ours** for additives. We must cite and differentiate. |
| CTD exposome for 7 neurodevelopmental disorders | Gao et al. 2025, *Toxics* (10.3390/toxics13040282) | CTD-based pollutant–NDD enrichment already published |
| Xenobiotic-regulating genes in ASD | Santos et al. 2022, *Front Neurosci* (PMID 35663546) | Gene–environment angle via variants |
| CTD ↔ adverse-outcome pathways | Davis et al. 2025, *F1000Res* (PMID 42245117) | Tooling overlap |
| Microplastics ↔ ASD (animal) | Zaheer et al. 2022, *Environ Int* (10.1016/j.envint.2022.107121); Fowler et al. 2025, *Horm Behav*; Jeong 2021 & Tian 2024, *J Hazard Mater* (maternal nanoplastics → offspring brain) | Phenotype evidence exists |
| Microplastics + DEHP, ASD-risk genes | 2026, *Ecotoxicol Environ Saf* (PMID 42600301, 10.1016/j.ecoenv.2026.120659): Shank3/Nlgn1 down, mTOR | Closest "microplastic × autism-risk gene" paper; tests a handful of genes experimentally |
| Nanoplastics in human cortical organoids | Huang et al. 2025, *J Nanobiotechnol* (PMID 40597354) | Human brain-organoid transcriptomics exists (PP-NPs) |
| BPA prenatal exposure and autism-gene expression | Thongkorn 2019 & 2021 (*Sci Rep*), 2023 (*Biol Sex Differ*), Sukjamnong 2026 (*Biol Direct*, 10.1186/s13062-026-00803-6) | Rodent prenatal BPA × autism genes is well covered |
| Narrative/integrative reviews | Lee & Sayes 2026 (*J Hazard Mater*); Pathophysiology 2026 (PMID 43081296, 10.3390/pathophysiology33040090); Ayoub 2026 (*Curr Issues Mol Biol*); Grillo et al. 2026 ("Microplastics as a Silent Threat to Child Neurodevelopment") | Hypothesis already framed in reviews |

## Apparent gaps (from this screen)
1. **Systematic SFARI-wide integration for microplastic/polymer exposures.** PubMed title/abstract query
   `(microplastic* OR nanoplastic*) AND (SFARI OR "autism risk gene*" OR "ASD risk gene*")` returned **1** record
   (the PP-MP+DEHP mouse study above). No computational SFARI × polymer-exposure × prenatal-expression analysis found.
2. **Study-bias-calibrated CTD enrichment.** `CTD AND ("study bias" OR "research bias" OR "publication bias") AND gene*` returned **0**.
   Our size-matched random-chemical null shows the raw enrichment (hypergeometric p ≈ 1e-47 for additives) collapses to
   0.97× (p = 0.87). If this reproduces on Carter & Blizard's design and gene list, that is a **methodological
   finding** worth reporting, but we have **not** replicated their analysis, used a different gene set (SFARI vs AutDB),
   and our null does not control per-gene study intensity. It does not yet show their conclusions are wrong.
3. **Measured data rather than curated edges.** No paper found that tests whether autism-risk genes are
   enriched among **differentially expressed genes in real microplastic-exposed human neural/placental/organoid RNA-seq**
   with a proper background and prenatal-expression filter.

## Recommended path to a publishable, novel result
1. **Replication + calibration paper (low risk, quick).** Reproduce Carter & Blizard (AutDB, CTD of the time and current),
   then show effect of calibrating for study bias across all CTD chemicals, not just plastics. Frames the contribution as a
   cautionary/methods result with plastics as case study.
2. **Measured-data study (higher novelty).** Collect public GEO/SRA RNA-seq of micro/nanoplastic exposures (cerebral organoids,
   neural progenitors, fetal/rodent brain, trophoblast/placenta), re-process uniformly, and test SFARI/prenatal-gene
   enrichment among DEGs with permutation nulls; compare against BPA/phthalate datasets. Needs a dataset inventory first
   (not yet done) and likely small n, so pre-register the analysis.
3. **Exploit what reviewers lack:** rank genes by evidence convergence across *measured* datasets, not curated edges,
   and propose a short list for wet-lab validation.

## Search log (for reproducibility)
| Source | Query | Result |
|---|---|---|
| PubMed MCP | `microplastics autism` | 14 records |
| PubMed MCP | `nanoplastics neurodevelopment transcriptome autism-related genes` | 0 (overly strict AND) |
| E-utilities | `SFARI[tiab] AND (BrainSpan[tiab] OR prenatal[tiab]) AND (bisphenol OR phthalate OR plastic*)` | 1 (unrelated translation review) |
| E-utilities | `"Comparative Toxicogenomics Database"[tiab] AND autism[tiab] AND (plastic* OR bisphenol OR phthalate)` | 4 |
| E-utilities | `(microplastic* OR nanoplastic*) AND (SFARI OR "autism risk gene*" OR "ASD risk gene*")` | 1 |
| E-utilities | `(CTD OR "Comparative Toxicogenomics Database") AND (study/research/publication bias) AND gene*` | 0 |
| E-utilities | `(microplastic* OR nanoplastic*) AND (bioinformatic* OR "network toxicology" OR "molecular docking") AND (autis* OR neurodevelopment*)` | 3 |
| Consensus | autism genes × environmental pollutants/BPA/phthalates database analysis | 30 returned, read |
| Consensus | micro/nanoplastics prenatal exposure ASD gene expression | 30 returned, read |

## Caveats
- Absence from PubMed ≠ absence in the literature (preprints, supplementary data, non-English, conference abstracts).
- Publication dates in this session run to Nov 2026; re-run these queries immediately before submission.
- Journal titles/quality were not appraised; some retrieved items are reviews in lower-tier venues.
