# Documentation-Code Consistency Auditor

A Claude Code skill that checks public user documentation against the code it describes. It works out what changed between two releases, reads the current code to see what it actually does, finds the documentation sections that describe that behaviour, and reports each mismatch with evidence.

The code is treated as the source of truth. Each finding follows this chain:

`Commit → Code Change → Implemented Behavior → Documentation Section → Audit Finding`

Findings are classified against the ISO/IEC/IEEE 26514:2022 Clause 7 information-quality characteristics (7.2 Correctness through 7.7 Accessibility). Each audit produces an HTML report that includes range statistics, per-finding evidence, suggested fixes as unified diffs, and the cost of the audit.

## Contents

| Path | Purpose |
|------|---------|
| `SKILL.md` | Entry point: the skill's purpose, principles and workflow |
| `references/` | Step-by-step procedures (scope resolution, commit analysis, implementation analysis, documentation mapping, traceability, finding template, HTML report, report design) and `report.css` |
| `tools/audit_cost.js` | Tracks the cost of an audit (main session plus subagents) |
| `tools/build_report.js` | Builds the self-contained HTML report from the report data JSON |
| `tools/example.report-data.json` | Example report data showing the schema |
| `tools/get_code_diff.py`, `tools/get_git_diff.py` | Get commit metadata, diffs and modified symbols from the code repo |
| `tools/extract_doc_nodes.py` | Extracts Markdown sections and Python docstrings, with line numbers |
| `tools/search_and_read_docs.py` | Searches the docs repo for modified symbols |
| `schema/output_schema.json` | JSON Schema for structured audit output |
| `prompts/` | Evaluation prompts (diff only, and diff plus requirements) |
| `tests/test_skill_eval.py` | Validates the output schema and the traceability rules |

## Setup

### Prerequisites

- [Claude Code](https://claude.com/claude-code)
- Git
- Node.js (for `audit_cost.js` and `build_report.js`)
- Python 3.8+ (for the Python tools; they use only the standard library)
- Optional: `gh` CLI, for resolving releases from GitHub Releases
- Optional: the ECC plugin's cost-tracker hook, which writes `~/.claude/metrics/costs.jsonl`. Without it, the report shows the main-session cost as not measured. Subagent costs are still calculated from their transcripts.

### Install

1. Put this folder in your Claude Code skills directory:
   - Personal: `~/.claude/skills/documentation-code-consistency-auditor/`
   - Per project: `<project>/.claude/skills/documentation-code-consistency-auditor/`
2. Restart Claude Code, or start a new session. The skill should then appear as `documentation-code-consistency-auditor`.
3. Optional: install the test dependencies:
   ```bash
   pip install pytest jsonschema
   ```

### Repositories

The audit needs a **code repository** and a **documentation repository**. These can be the same repo. The Python tools read their locations from environment variables:

```bash
export CODE_REPO_DIR=/path/to/code-repo   # default: ../code-repo
export DOCS_REPO_DIR=/path/to/docs-repo   # default: ../docs-repo
```

## Usage

### Run an audit

Start Claude Code from the project folder, then call the skill:

```
/documentation-code-consistency-auditor
```

Or ask in plain language:

```
Audit the docs in ../docs-repo against the code in ../code-repo.
Audit commits v2.3.0..v2.4.0 for documentation inconsistencies.
Check whether commit a4f8c2b requires documentation updates.
```

**Default scope:** if you don't give a range, the skill compares the **previous release with the current release** (`A..B`). It finds the releases from tags, GitHub releases, version files or release branches, then matches each one to the corresponding documentation version. It asks you for a baseline only if it cannot find a release boundary. If you give a commit, range, branch or version, that replaces the default.

### What the skill does

1. Records a cost baseline (`node tools/audit_cost.js baseline`).
2. Resolves the release scope and the matching docs versions.
3. Analyses the commits and collects range statistics.
4. Reads the current implementation of the affected code.
5. Maps the changes to documentation sections.
6. Validates traceability and writes findings using `references/finding-template.md`.
7. Builds the HTML report and gives you its path and a short summary in chat.

### Output

- A summary in chat: the scope, the limitations, and the report path.
- An HTML report containing:
  - Total cost in dollars and tokens
  - Range statistics
  - Counts of Clause 7 tags
  - For each finding: traceability boxes, verbatim doc and code excerpts, and the fix as a unified diff
- The report data as JSON (`doc-audit-report-<from>-<to>.json`), the source the HTML is built from

### Run the tools on their own

Run these from the project folder, not from the skill folder. `<skill>` stands for the path to this skill folder.

```bash
# Commit metadata, diff and modified symbols for one commit
python <skill>/tools/get_code_diff.py <commit-ref>

# Structured documentation nodes (sections and docstrings)
python <skill>/tools/extract_doc_nodes.py /path/to/docs

# Find docs that mention particular symbols
python <skill>/tools/search_and_read_docs.py parse_config retry_limit --docs_dir /path/to/docs

# Audit cost: run at the start, then just before writing the report
node <skill>/tools/audit_cost.js baseline
node <skill>/tools/audit_cost.js final

# Build the HTML report from the report data JSON (model: <skill>/tools/example.report-data.json)
node <skill>/tools/build_report.js doc-audit-report-v1.0-v2.0.json [output-dir]
```

`audit_cost.js` and `build_report.js` must run from the project folder, because they find the session by working directory. From the skill folder, `audit_cost.js` either fails or attaches the baseline to an unrelated session. An audit outputs two files, side by side in your working directory (never inside the audited repos): `doc-audit-report-<from>-<to>.json` (the report data) and `doc-audit-report-<from>-<to>.html` (built from it). The schema is documented in the header comment of `build_report.js`.

### Run the tests

```bash
pytest tests/
```

## Notes

- Commit messages tell the skill where to look, but they do not count as evidence of behaviour. Only the code does.
- An internal or non-user-visible change is not reported as a documentation defect.
- When the evidence is not enough to confirm a finding, the finding is marked as needing verification.
- The token prices in `tools/audit_cost.js` are hard-coded. Update them when prices change.
