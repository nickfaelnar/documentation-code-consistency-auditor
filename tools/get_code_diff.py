"""
tools/get_code_diff.py
Extracts commit metadata, unified code diff, and altered surface entities
from CODE_REPO_DIR to establish forward traceability.
"""

import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Dict, List, Set

CODE_REPO_DIR = Path(os.environ.get("CODE_REPO_DIR", "../code-repo"))


def get_commit_metadata(commit_ref: str) -> Dict[str, str]:
    """Extracts commit hash, author, date, and commit message (intent proxy)."""
    fmt = "%H%n%an%n%ad%n%B"
    cmd = ["git", "-C", str(CODE_REPO_DIR), "log", "-1", f"--pretty=format:{fmt}", commit_ref]
    result = subprocess.run(cmd, capture_output=True, text=True, check=True)
    parts = result.stdout.split("\n", 3)
    return {
        "commit_id": parts[0].strip(),
        "author": parts[1].strip(),
        "date": parts[2].strip(),
        "commit_message": parts[3].strip() if len(parts) > 3 else ""
    }


def get_commit_diff(commit_ref: str) -> str:
    """Extracts the minimal unified git diff for the commit."""
    cmd = ["git", "-C", str(CODE_REPO_DIR), "diff", f"{commit_ref}^!", "--minimal", "-U3"]
    result = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return result.stdout.strip()


def extract_modified_symbols(diff_text: str) -> List[str]:
    """
    Heuristically extracts altered function, class, and parameter symbols
    from diff hunks to seed documentation queries in DOCS_REPO_DIR.
    """
    symbols: Set[str] = set()
    
    # Match function and method definitions (Python, JS/TS, etc.)
    func_pattern = re.compile(r"^[+-]\s*(?:async\s+)?def\s+([a-zA-Z_][a-zA-Z0-9_]*)", re.MULTILINE)
    class_pattern = re.compile(r"^[+-]\s*class\s+([a-zA-Z_][a-zA-Z0-9_]*)", re.MULTILINE)
    
    for match in func_pattern.finditer(diff_text):
        symbols.add(match.group(1))
    for match in class_pattern.finditer(diff_text):
        symbols.add(match.group(1))

    # Match altered parameters and CLI flags
    flag_pattern = re.compile(r"^[+-].*?(--[a-zA-Z0-9_-]+)", re.MULTILINE)
    for match in flag_pattern.finditer(diff_text):
        symbols.add(match.group(1))

    return sorted(list(symbols))


def inspect_code_change(commit_ref: str) -> Dict:
    """Main entrypoint for Phase 1 Commit Analysis."""
    if not CODE_REPO_DIR.exists():
        raise FileNotFoundError(f"CODE_REPO_DIR does not exist at {CODE_REPO_DIR.resolve()}")

    meta = get_commit_metadata(commit_ref)
    diff = get_commit_diff(commit_ref)
    symbols = extract_modified_symbols(diff)

    return {
        "metadata": meta,
        "diff": diff,
        "impacted_symbols": symbols
    }


if __name__ == "__main__":
    ref = sys.argv[1] if len(sys.argv) > 1 else "HEAD"
    output = inspect_code_change(ref)
    import json
    print(json.dumps(output, indent=2))