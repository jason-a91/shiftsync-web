"""Geneticist: curated autism-gene evidence from SFARI Gene."""
import pandas as pd

NAME = "Geneticist"
ROLE = "Curates autism candidate genes (SFARI Gene scores 1-3, syndromic flag) as the target gene set."
URL = "https://gene.sfari.org/wp-content/themes/sfari-gene/utilities/download-csv.php?api-endpoint=genes"


def run(study):
    path = study.fetch("sfari_gene", URL, "sfari_genes.csv")
    df = pd.read_csv(path)
    df = df.rename(columns={"gene-symbol": "gene", "ensembl-id": "ensembl", "gene-score": "sfari_score",
                            "genetic-category": "category", "number-of-reports": "n_reports"})
    df["gene"] = df["gene"].str.upper().str.strip()
    df["sfari_score"] = pd.to_numeric(df["sfari_score"], errors="coerce")  # NaN = syndromic-only/unscored
    df["syndromic"] = pd.to_numeric(df["syndromic"], errors="coerce").fillna(0).astype(int)
    df = df.drop_duplicates("gene")[["gene", "ensembl", "sfari_score", "syndromic", "category", "n_reports"]]
    study.state["asd"] = df.set_index("gene")
    n1, n2 = (df.sfari_score == 1).sum(), (df.sfari_score <= 2).sum()
    study.note(f"SFARI Gene: {len(df)} genes; score1={n1}; score<=2={n2}; syndromic={int(df.syndromic.sum())}")
