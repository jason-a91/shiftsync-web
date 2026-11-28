"""Statistics helpers. Kept dependency-light and unit-tested."""
from __future__ import annotations

import numpy as np
from scipy.stats import hypergeom


def bh_fdr(p) -> np.ndarray:
    """Benjamini-Hochberg adjusted p-values (monotone, capped at 1)."""
    p = np.asarray(p, dtype=float)
    n = p.size
    if n == 0:
        return p
    order = np.argsort(p)
    ranked = p[order] * n / (np.arange(n) + 1)
    ranked = np.minimum.accumulate(ranked[::-1])[::-1]
    out = np.empty(n)
    out[order] = np.minimum(ranked, 1.0)
    return out


def hypergeom_enrichment(overlap: int, set_size: int, hits_in_universe: int, universe: int) -> float:
    """P(X >= overlap) drawing set_size genes from a universe containing hits_in_universe hits."""
    if set_size == 0 or universe == 0:
        return 1.0
    return float(hypergeom.sf(overlap - 1, universe, hits_in_universe, set_size))


def empirical_p(observed: float, null: np.ndarray) -> float:
    """One-sided (>=) Monte-Carlo p-value with the +1 correction (never exactly 0)."""
    null = np.asarray(null, dtype=float)
    return float((1 + np.sum(null >= observed)) / (null.size + 1))
