
---
name: documentation-code-consistency-auditor
description: Audits public user documentation against software implementation and commit changes, identifying and validating documentation inconsistencies.
---

# Documentation-Code Consistency Auditor

## Purpose

Audit public user documentation against the current software implementation, using commit history to identify changes that may have affected documented behavior.

The codebase is the source of truth for implemented behavior.

The audit must produce evidence-based findings that explain:

- What changed.
- What the current implementation actually does.
- Which documentation content is affected.
- What is inaccurate, incomplete, unclear, or otherwise deficient.
- Which ISO/IEC/IEEE 26514:2022 information-quality characteristic(s) apply.

## Inputs

- **Codebase:** Source code and relevant configuration.
- **Public user documentation:** Manuals, help pages, guides, API/user-facing references, or other supplied documentation.
- **Commit range, commit(s) or versions (optional):** Changes to investigate. An explicit value overrides the default scope.

**Default scope:** if nothing is supplied, audit the **previous release versus the current release** of the project repository (`A..B`), against the **documentation versions that correspond to those releases**. Resolve the releases and the matching docs versions with `references/release-scope-resolution.md`. Do not ask the user for a baseline unless that procedure finds no usable release boundary.

## Governing Principles

1. Treat the implementation at the current release (or the user-specified end ref) as authoritative evidence of actual behavior, and audit the documentation version that corresponds to it.
2. Use commits to identify changes and likely documentation impact; do not treat commit messages as proof of behavior.
3. Do not assume every code change requires a documentation change. Internal refactoring and non-user-visible changes may not affect public documentation.
4. Do not invent files, symbols, documentation sections, links, behavior, or traceability relationships.
5. Distinguish change-induced inconsistencies from pre-existing documentation problems and issues that cannot be established with available evidence.
6. Cite precise repository paths, symbols, line ranges, commit identifiers, and documentation headings/locations wherever available.
7. If evidence is insufficient, state the limitation and mark the finding as needing verification.
8. Apply ISO/IEC/IEEE 26514:2022 carefully. Use its information-quality characteristics as the primary standards-based classification. Do not label every diagnostic concept as a separate formal characteristic.

## Audit Workflow

**Step 0, before anything else:** run `node tools/audit_cost.js baseline` (see `references/html-report.md`, "Step 0") and state its baseline line in chat. Cost is tracked from the start, so do not skip this or defer it. The tool also tracks **every subagent's tokens and dollars** from the agents' own transcripts, so any agents you spawn are costed automatically. Do not rely on the token counts in their completion notifications.

Then follow the detailed procedures in these references, in order:

1. `references/release-scope-resolution.md` (resolve previous and current release, and the docs version for each; state the resolved scope in chat)
2. `references/commit-analysis.md` (also collect the range statistics listed in `references/html-report.md`)
3. `references/implementation-analysis.md`
4. `references/documentation-mapping.md`
5. `references/traceability-and-validation.md`
6. `references/finding-template.md`
7. `references/html-report.md` (always produce the report; do not ask. Write the report data as `doc-audit-report-<from>-<to>.json`, then build `doc-audit-report-<from>-<to>.html` from it with `tools/build_report.js`. These two files are the audit's only output.) and `references/report-design.md` (the fixed look and page structure: inline `references/report.css` verbatim, so every report looks the same)

## ISO/IEC/IEEE 26514:2022 Classification

For each validated documentation finding, assign one or more applicable information-quality characteristics from Clause 7:

- **7.2 Correctness**
- **7.3 Consistency**
- **7.4 Comprehensibility**
- **7.5 Conciseness**
- **7.6 Minimalism**
- **7.7 Accessibility**

For every assigned characteristic:

- Record the relevant clause number.
- Explain why the evidence supports the classification.
- Identify the specific documentation problem.

Use **Clarity** as a diagnostic tag, normally associated with Comprehensibility (7.4), rather than presenting it as a separate Clause 7 characteristic.

Assess **Usability impact** separately. Usability is important to the standard's user-centred approach, but it is not one of the six information-quality characteristics listed above.

Do not force a Clause 7 tag if the issue is outside the scope of those characteristics or the evidence does not support one. Explain the limitation.

## Expected Output

Produce:

1. A concise audit summary, including scope and limitations.
2. A change inventory showing which changes do and do not affect user-facing behavior.
3. A traceability chain for each finding:

   `Commit → Code Change → Implemented Behavior → Documentation Section → Audit Finding`

4. A findings register using `references/finding-template.md`.
5. A list of investigated changes for which no documentation update is required, where relevant.
6. Unresolved questions and evidence gaps.
7. **An HTML report, always**, built per `references/html-report.md` and styled per `references/report-design.md` (same stylesheet, hero, findings strip, rail and diff markup every time). It must include:
   - The **total cost** of the audit in dollars and tokens: main-session delta from the baseline recorded at step 0, plus a per-agent breakdown (`node tools/audit_cost.js final`), with the combined total.
   - **Range statistics**: commits (total, non-merge, merge), files changed by status, lines added/removed, files by area, authors, squash or large commits, and triage counts.
   - A **Clause 7 tag count summary**: findings per clause (7.2 to 7.7 plus "no tag"), with finding IDs, computed from the final register. Each characteristic name opens a modal describing it.
   - For each finding: the traceability chain as **boxes**; the **verbatim documentation and code text** with file and line, not just the references; Clause 7 tags as **bullets**, each with its own rationale; and the fix as a **unified diff** naming the file, the line number and the exact change.

   Report the file path and a short summary in chat. Do not repeat the whole report there.

## Finding Threshold

Report a finding only when the available evidence supports a specific documentation issue.

A code change with no identified user-facing effect is not, by itself, a documentation defect.

A missing documentation reference is not automatically a defect. First determine whether the behavior is intended to be documented for users.
