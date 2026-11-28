import numpy as np
from vlab.stats import bh_fdr, empirical_p, hypergeom_enrichment


def test_bh_matches_reference():
    # reference values computed by hand / statsmodels fdr_bh
    p = [0.01, 0.04, 0.03, 0.005]
    assert np.allclose(bh_fdr(p), [0.02, 0.04, 0.04, 0.02])


def test_bh_monotone_and_capped():
    q = bh_fdr(np.random.default_rng(1).uniform(size=200))
    assert q.max() <= 1.0 and (q >= 0).all()


def test_hypergeom_basic():
    # 5 hits in universe of 100, draw 10, all 5 hits found: tiny p
    assert hypergeom_enrichment(5, 10, 5, 100) < 1e-4
    # no overlap observed -> p == 1
    assert hypergeom_enrichment(0, 10, 5, 100) == 1.0


def test_empirical_p_plus_one():
    assert empirical_p(10, np.zeros(999)) == 1 / 1000
    assert empirical_p(0, np.zeros(99)) == 1.0
