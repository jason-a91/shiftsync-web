"""Core plumbing: study context, cached downloads, HTTP with retries, provenance."""
from __future__ import annotations

import datetime as dt
import hashlib
import json
import logging
import subprocess
import time
from pathlib import Path

import requests
import yaml

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RESULTS_DIR = ROOT / "results"

log = logging.getLogger("vlab")


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def http(method: str, url: str, *, retries: int = 4, timeout: int = 90, **kw) -> requests.Response:
    """requests wrapper with exponential backoff on network errors / 429 / 5xx."""
    kw.setdefault("headers", {}).setdefault("User-Agent", "vlab-research-pipeline/0.1")
    err: Exception | None = None
    for i in range(retries):
        try:
            r = requests.request(method, url, timeout=timeout, **kw)
            if r.status_code in (429, 500, 502, 503, 504):
                raise requests.HTTPError(f"{r.status_code} from {url}")
            r.raise_for_status()
            return r
        except Exception as e:  # noqa: BLE001 - retry any transport problem
            err = e
            time.sleep(2 ** i)
    raise RuntimeError(f"GET/POST failed after {retries} tries: {url}: {err}")


class Study:
    """Shared state for one study run. Agents read/write ``state`` and call ``record``."""

    def __init__(self, config_path: str | Path):
        self.config_path = Path(config_path)
        self.config = yaml.safe_load(self.config_path.read_text())
        self.id = self.config["study"]["id"]
        self.out = RESULTS_DIR / self.id
        (self.out / "tables").mkdir(parents=True, exist_ok=True)
        (self.out / "figures").mkdir(parents=True, exist_ok=True)
        DATA_DIR.mkdir(exist_ok=True)
        self.state: dict = {}
        self.provenance: dict = {
            "study": self.id,
            "started_utc": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
            "git_commit": self._git_commit(),
            "datasets": {},
            "agents": [],
            "notes": [],
        }
        self.seed = int(self.config.get("random_seed", 20260101))

    @staticmethod
    def _git_commit() -> str:
        try:
            return subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
        except Exception:  # noqa: BLE001
            return "unknown"

    # -- data access -------------------------------------------------------
    def fetch(self, key: str, url: str, filename: str) -> Path:
        """Download once into data/, record URL + date + sha256 for provenance."""
        path = DATA_DIR / filename
        if not path.exists():
            log.info("downloading %s", url)
            tmp = path.with_suffix(path.suffix + ".part")
            with requests.get(url, stream=True, timeout=300,
                              headers={"User-Agent": "Mozilla/5.0 vlab"}) as r:
                r.raise_for_status()
                with tmp.open("wb") as fh:
                    for chunk in r.iter_content(1 << 20):
                        fh.write(chunk)
            tmp.rename(path)
            meta = {"url": url, "retrieved_utc": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")}
            path.with_suffix(path.suffix + ".meta.json").write_text(json.dumps(meta))
        meta_p = path.with_suffix(path.suffix + ".meta.json")
        meta = json.loads(meta_p.read_text()) if meta_p.exists() else {"url": url}
        meta.update(file=filename, bytes=path.stat().st_size, sha256=_sha256(path))
        self.provenance["datasets"][key] = meta
        return path

    def note(self, text: str) -> None:
        log.info(text)
        self.provenance["notes"].append(text)

    def save_table(self, df, name: str) -> Path:
        p = self.out / "tables" / f"{name}.csv"
        df.to_csv(p, index=False)
        return p

    def finish(self) -> None:
        self.provenance["finished_utc"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
        (self.out / "provenance.json").write_text(json.dumps(self.provenance, indent=2, default=str))
