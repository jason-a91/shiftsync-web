from vlab.agents.developmental import _age_weeks, _stage
from vlab.agents.toxicologist import _direction


def test_stage_assignment():
    assert _stage("8 pcw") == "early_prenatal" and _stage("12 pcw") == "early_prenatal"
    assert _stage("13 pcw") == "mid_prenatal" and _stage("24 pcw") == "mid_prenatal"
    assert _stage("37 pcw") == "late_prenatal"
    assert _stage("4 mos") == "postnatal" and _stage("30 yrs") == "postnatal"
    assert _age_weeks("1 yrs") > _age_weeks("37 pcw")


def test_direction_parsing():
    assert _direction("decreases^expression") == "decrease"
    assert _direction("increases^activity") == "increase"
    assert _direction("decreases^expression|increases^expression") == "mixed"
    assert _direction("affects^reaction|increases^phosphorylation") == "other"
    assert _direction(None) == "other"
