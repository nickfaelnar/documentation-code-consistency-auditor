"""
tools/search_and_read_docs.py
Queries the public user documentation repository (DOCS_REPO_DIR) for sections,
code blocks, and paragraphs describing affected code symbols and concepts.
"""

import json
import os
import re
import sys
from pathlib import Path
from typing import Dict, List, Optional

DOCS_REPO_DIR = Path(os.environ.get("DOCS_REPO_DIR", "../docs-repo"))


def search_doc_nodes(
    symbols: List[str],
    docs_path: Optional[Path] = None,
    file_glob: str = "**/*.md"
) -> List[Dict]:
    """
    Searches documentation files for mentions of modified symbols, parameters,
    CLI flags, or concepts.
    """
    target_repo = docs_path or DOCS_REPO_DIR
    if not target_repo.exists():
        raise FileNotFoundError(f"DOCS_REPO_DIR does not exist at {target_repo.resolve()}")

    if not symbols:
        return []

    # Compile regex pattern for word-boundary matching across symbols
    escaped_symbols = [re.escape(s) for s in symbols if s.strip()]
    if not escaped_symbols:
        return []
        
    pattern = re.compile(r"\b(" + "|".join(escaped_symbols) + r")\b", re.IGNORECASE)

    matched_nodes = []

    for file_path in target_repo.glob(file_glob):
        if not file_path.is_file():
            continue

        try:
            lines = file_path.read_text(encoding="utf-8").splitlines()
        except Exception as err:
            print(f"Skipping unreadable file {file_path}: {err}", file=sys.stderr)
            continue

        rel_path = str(file_path.relative_to(target_repo))
        current_heading = "General"
        buffer_lines: List[str] = []
        start_line = 1

        for idx, line in enumerate(lines, start=1):
            heading_match = re.match(r"^#{1,6}\s+(.+)$", line.strip())
            if heading_match:
                # Flush previous paragraph buffer if it contains matches
                content = "\n".join(buffer_lines).strip()
                found = pattern.findall(content)
                if found:
                    matched_nodes.append({
                        "file": rel_path,
                        "section": current_heading,
                        "line_range": f"L{start_line}-L{idx - 1}",
                        "matched_symbols": sorted(list(set(found))),
                        "excerpt": content
                    })
                buffer_lines = []
                current_heading = heading_match.group(1).strip()
                start_line = idx
            elif not line.strip():
                # Flush paragraph on blank line
                content = "\n".join(buffer_lines).strip()
                found = pattern.findall(content)
                if found:
                    matched_nodes.append({
                        "file": rel_path,
                        "section": current_heading,
                        "line_range": f"L{start_line}-L{idx - 1}",
                        "matched_symbols": sorted(list(set(found))),
                        "excerpt": content
                    })
                buffer_lines = []
                start_line = idx + 1
            else:
                buffer_lines.append(line)

        # Flush trailing block at end of file
        content = "\n".join(buffer_lines).strip()
        found = pattern.findall(content)
        if found:
            matched_nodes.append({
                "file": rel_path,
                "section": current_heading,
                "line_range": f"L{start_line}-L{len(lines)}",
                "matched_symbols": sorted(list(set(found))),
                "excerpt": content
            })

    return matched_nodes


if __name__ == "__main__":
    # Command-line usage: python search_and_read_docs.py symbol1 symbol2 --docs_dir /path/to/docs
    import argparse

    parser = argparse.ArgumentParser(description="Search documentation repo for modified code symbols.")
    parser.add_argument("symbols", nargs="+", help="Code symbols, functions, or flags to search for")
    parser.add_argument("--docs_dir", default=str(DOCS_REPO_DIR), help="Path to DOCS_REPO_DIR")
    args = parser.parse_args()

    results = search_doc_nodes(args.symbols, docs_path=Path(args.docs_dir))
    print(json.dumps(results, indent=2))