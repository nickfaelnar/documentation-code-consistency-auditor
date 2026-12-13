"""
tools/extract_doc_nodes.py
Extracts granular, structured documentation nodes (docstrings and Markdown sections)
with line numbers and symbol anchors to establish verifiable traceability links.
"""

import ast
import json
import os
import re
import sys
from pathlib import Path
from typing import Dict, List, Optional


def extract_python_docstrings(file_path: Path, base_dir: Path) -> List[Dict]:
    """Extracts module, class, and function docstrings using Python AST."""
    nodes = []
    try:
        source_code = file_path.read_text(encoding="utf-8")
        tree = ast.parse(source_code, filename=str(file_path))
    except Exception as err:
        print(f"Error parsing Python file {file_path}: {err}", file=sys.stderr)
        return nodes

    rel_path = str(file_path.relative_to(base_dir))

    for item in ast.walk(tree):
        if isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef, ast.Module)):
            doc = ast.get_docstring(item)
            if doc:
                node_type = type(item).__name__.lower().replace("def", "")
                name = getattr(item, "name", "module")
                start_line = getattr(item, "lineno", 1)
                end_line = getattr(item, "end_lineno", start_line + doc.count("\n"))

                nodes.append({
                    "node_id": f"{rel_path}::{name}::L{start_line}",
                    "file": rel_path,
                    "node_type": f"{node_type}_docstring",
                    "target_symbol": name,
                    "line_range": f"L{start_line}-L{end_line}",
                    "content": doc.strip()
                })
    return nodes


def extract_markdown_nodes(file_path: Path, base_dir: Path) -> List[Dict]:
    """
    Extracts heading sections and paragraphs from Markdown files,
    tracking exact line coordinates and section anchors.
    """
    nodes = []
    try:
        lines = file_path.read_text(encoding="utf-8").splitlines()
    except Exception as err:
        print(f"Error reading Markdown file {file_path}: {err}", file=sys.stderr)
        return nodes

    rel_path = str(file_path.relative_to(base_dir))
    current_heading = "Top-level Overview"
    current_block_lines: List[str] = []
    block_start_line = 1

    for idx, line in enumerate(lines, start=1):
        # Detect markdown heading
        heading_match = re.match(r"^(#{1,6})\s+(.+)$", line.strip())
        if heading_match:
            # Flush preceding paragraph if non-empty
            if any(text.strip() for text in current_block_lines):
                content_text = "\n".join(current_block_lines).strip()
                nodes.append({
                    "node_id": f"{rel_path}::{current_heading}::L{block_start_line}",
                    "file": rel_path,
                    "node_type": "markdown_section",
                    "target_symbol": current_heading,
                    "line_range": f"L{block_start_line}-L{idx - 1}",
                    "content": content_text
                })
                current_block_lines = []

            current_heading = heading_match.group(2).strip()
            block_start_line = idx
        elif not line.strip():
            # Paragraph boundary on empty line
            if any(text.strip() for text in current_block_lines):
                content_text = "\n".join(current_block_lines).strip()
                nodes.append({
                    "node_id": f"{rel_path}::{current_heading}::L{block_start_line}",
                    "file": rel_path,
                    "node_type": "markdown_section",
                    "target_symbol": current_heading,
                    "line_range": f"L{block_start_line}-L{idx - 1}",
                    "content": content_text
                })
                current_block_lines = []
            block_start_line = idx + 1
        else:
            current_block_lines.append(line)

    # Flush final block
    if any(text.strip() for text in current_block_lines):
        content_text = "\n".join(current_block_lines).strip()
        nodes.append({
            "node_id": f"{rel_path}::{current_heading}::L{block_start_line}",
            "file": rel_path,
            "node_type": "markdown_section",
            "target_symbol": current_heading,
            "line_range": f"L{block_start_line}-L{len(lines)}",
            "content": content_text
        })

    return nodes


def extract_all_nodes(target_dir: str) -> List[Dict]:
    """Recursively scans target_dir for Markdown and Python documentation nodes."""
    base = Path(target_dir)
    if not base.exists():
        raise FileNotFoundError(f"Target directory {base.resolve()} does not exist.")

    extracted = []
    for md_file in base.rglob("*.md"):
        extracted.extend(extract_markdown_nodes(md_file, base))

    for py_file in base.rglob("*.py"):
        extracted.extend(extract_python_docstrings(py_file, base))

    return extracted


if __name__ == "__main__":
    docs_dir = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("DOCS_REPO_DIR", "../docs-repo")
    nodes = extract_all_nodes(docs_dir)
    print(json.dumps(nodes, indent=2))