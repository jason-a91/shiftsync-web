"""Study runner: executes agents in order, times them, records provenance."""
import logging
import time
import traceback

from .agents import (developmental, geneticist, librarian, prioritizer, reporter, statistician,
                     systems, toxicologist)
from .core import Study

AGENTS = [geneticist, developmental, toxicologist, statistician, prioritizer, systems, librarian, reporter]


def run_study(config_path, quick: bool = False) -> Study:
    study = Study(config_path)
    if quick:
        study.config["statistics"]["null_draws"] = 200
        study.config["literature"]["max_gene_queries"] = 5
    for agent in AGENTS:
        t0 = time.time()
        logging.getLogger("vlab").info("== %s: %s", agent.NAME, agent.ROLE)
        try:
            agent.run(study)
            status = "ok"
        except Exception:  # noqa: BLE001
            status = "failed"
            study.note(f"ERROR in {agent.NAME}:\n{traceback.format_exc()}")
            if agent in (geneticist, developmental, toxicologist, statistician, prioritizer):
                study.finish()
                raise  # core analysis agents are not optional
        study.provenance["agents"].append({"agent": agent.NAME, "role": agent.ROLE, "status": status,
                                           "seconds": round(time.time() - t0, 1)})
    study.finish()
    return study
