import argparse
import logging

from .pipeline import run_study

ap = argparse.ArgumentParser(prog="vlab", description="Run a virtual-lab study")
ap.add_argument("study", help="path to study YAML")
ap.add_argument("--quick", action="store_true", help="fewer null draws / literature queries (smoke test)")
args = ap.parse_args()
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s", datefmt="%H:%M:%S")
s = run_study(args.study, quick=args.quick)
print(f"\nDone. Report: {s.out / 'report.md'}")
