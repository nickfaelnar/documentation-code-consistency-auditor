
# HTML Report, Cost Tracking and Range Statistics

## Objective

Every audit ends with a self-contained HTML report. Always produce it. Do not ask whether to.

The report carries three things beyond the findings: the **total cost** of running the audit, **range statistics**, and a **Clause 7 tag count summary**.

## Step 0: Cost baseline (do this before any other audit work)

Cost must be tracked from the start, not reconstructed at the end.

Use the bundled tool, run from the user's working directory:

```
node <skill-dir>/tools/audit_cost.js baseline
```

1. It finds the current session (the most recently modified transcript in `~/.claude/projects/<project-dir>/`), records the latest cumulative snapshot from `~/.claude/metrics/costs.jsonl` (`timestamp`, `model`, `input_tokens`, `output_tokens`, `cache_write_tokens`, `cache_read_tokens`, `estimated_cost_usd`), notes which subagents already exist, and writes `~/.claude/metrics/audit-baseline-<session>.json`. If the session has no snapshot yet, the baseline is `$0`.
2. State its first output line in chat: `Cost baseline: $<x> at <timestamp>`.
3. If Node is unavailable or the tool fails, do the same by hand (read the log, take the session's latest line) and say so in the report. If the log is missing or unreadable, say `cost tracking unavailable`. Never guess a dollar figure.
4. If the audit is resumed in a new session, run `baseline` again and say that earlier cost is not included.

### Subagents (every agent's tokens and dollars are tracked)

The cost tracker prices only the main transcript. Subagent usage is **not** in its figures, and for a fan-out audit it can be as large as the main session. The tool therefore prices every agent itself.

- It reads each agent's transcript at `~/.claude/projects/<project-dir>/<session>/subagents/agent-<id>.jsonl`, keeps the last usage entry per `message.id` (a message's usage repeats once per content block), and prices input, output, cache-write and cache-read tokens with the tracker's per-model rate table. It also reports tool calls and minutes.
- Agents spawned from the audit session are covered automatically. They do not need to self-report, and their prompts do not need to mention cost.
- **Do not use the token figure in an agent's completion notification for cost.** It excludes cache reads, which dominate the real usage (in one run the notifications summed to about 0.4M tokens while the transcripts held about 5.2M).
- Agents that run outside this session (remote, other tools, a workflow runner with its own transcripts) are not covered. If any were used, list them as `not tracked` in the report.
- Keep the rate table in `tools/audit_cost.js` in line with the ECC `cost-tracker.js` `RATE_TABLE`.

### Final figure

Immediately before writing the report, run:

```
node <skill-dir>/tools/audit_cost.js final
```

- **Audit cost = main-session delta (latest snapshot minus baseline) + the sum of agent costs.** Report all three numbers separately, and the total.
- Show the baseline, the snapshot timestamp (`asOf`) and the token deltas for the main session, and a per-agent table with input, output, cache write, cache read, dollars, tool calls and minutes.
- The tracker snapshot lags the latest turns, so the main figure is slightly understated. Label it "as of <timestamp>". Agent figures come from finished transcripts and are not lagged.
- If `final` warns that no baseline was found, say so in the report and treat the baseline as $0.
- Label all figures as estimates, not billing.

## Range statistics (collect during commit analysis)

Run git commands one item at a time. Tool calls time out at 120 s, so avoid large loops. Let `A..B` be the audited range: by default the previous release to the current release (see `release-scope-resolution.md`).

| Statistic | Command |
|---|---|
| Boundary refs, SHAs, dates | `git log -1 --format='%H %ad' --date=short <ref>` |
| Commits (total, non-merge, merge) | `git rev-list --count A..B`, add `--no-merges`, add `--merges` |
| Files changed by status (A/M/D/R) | `git diff --name-status A..B \| awk '{print substr($1,1,1)}' \| sort \| uniq -c` |
| Lines added/removed | `git diff --shortstat A..B` |
| Files by top-level area | `git diff --name-only A..B \| cut -d/ -f1-2 \| sort \| uniq -c \| sort -rn \| head` |
| Distinct authors | `git shortlog -sn A..B \| wc -l` |
| Squash or large commits | for each commit: `git show --stat --format= <sha> \| tail -1`. Flag any touching many files, since they hide per-PR boundaries. |
| Release notes / changelog entries | count added files or lines, by category, if the project keeps them |
| Docs corpus | file count, last commit date, whether the docs repo is archived or merged elsewhere |

Also report, from the audit itself:

- Changes triaged: Potentially user-facing / Apparently internal / Unclear (commit-analysis labels).
- Findings by causality (Change-induced / Pre-existing / Unattributed / Unverified) and by mapping outcome.
- Findings by severity.

If the range has no usable commit boundaries (not a git repo, no tags), record that as a scope limitation instead of leaving the table blank.

## Clause 7 tag count summary

Compute from the **final** findings register, after validation. Do not count candidates that were dropped.

| Clause | Characteristic | Findings tagged | Finding IDs |
|---|---|---|---|
| 7.2 | Correctness | n | DOC-... |
| 7.3 | Consistency | n | |
| 7.4 | Comprehensibility | n | |
| 7.5 | Conciseness | n | |
| 7.6 | Minimalism | n | |
| 7.7 | Accessibility | n | |
| none | No Clause 7 tag supported | n | |

- A finding with several tags counts once under each, so the column total can exceed the number of findings. State the number of findings and the number of tag assignments next to the table.
- Check the counts against the register before writing. Every count must equal the number of IDs listed in that row.
- Optional diagnostic tags (clarity, terminology, completeness, navigation, ...) may be shown in a separate table. Never merge them into the Clause 7 table.

### Characteristic definitions (modals)

Each characteristic name in the count table (and in each finding's Clause 7 bullets) is a `<button>` that opens a modal `<dialog>` with its description, so users can read what the characteristic means without leaving the page.

Use these descriptions. They are the skill's working definitions from `traceability-and-validation.md`, paraphrased for the report. Do not present them as quotations from the standard.

| Clause | Name | Modal text |
|---|---|---|
| 7.2 | Correctness | The documentation states behavior, facts, procedures or values accurately. Violated when a statement is wrong or no longer true. |
| 7.3 | Consistency | The documentation does not conflict with itself, and uses terminology, presentation and conventions consistently. Violated when two places disagree. |
| 7.4 | Comprehensibility | The intended audience can understand and interpret the information. Violated when it is ambiguous, confusing or hard to follow. |
| 7.5 | Conciseness | The documentation avoids unnecessary wording or repetition that makes it less efficient to use. |
| 7.6 | Minimalism | The documentation includes only what the user needs for their task. Violated by extra or obsolete content that distracts. |
| 7.7 | Accessibility | The information can be reached and used by all users, including those with accessibility needs. Violated by barriers to access. |

Each modal shows the clause number and name as its heading, the description, the finding IDs tagged with it in this report, and a **Close** button. Include the "none" row without a modal.

Markup pattern (keep it this small):

```html
<button type="button" data-dialog="c72">7.2 Correctness</button>
<dialog id="c72" aria-labelledby="c72-t">
  <h3 id="c72-t">7.2 Correctness</h3>
  <p>...description...</p>
  <p>Findings: DOC-001, DOC-002</p>
  <form method="dialog"><button>Close</button></form>
</dialog>
<script>
document.querySelectorAll('[data-dialog]').forEach(b =>
  b.addEventListener('click', () => document.getElementById(b.dataset.dialog).showModal()));
document.querySelectorAll('dialog').forEach(d =>
  d.addEventListener('click', e => { if (e.target === d) d.close(); }));
</script>
<noscript><style>dialog{display:block;position:static;margin:.5rem 0}</style></noscript>
```

Esc closes a `<dialog>` natively, and the backdrop click handler closes it too. The `noscript` rule makes the descriptions visible inline when scripts are disabled. Hide dialogs in the print stylesheet.

## Report structure (in order)

1. Header: project, previous and current release (tag, SHA, date), the docs version matched to each and how, whether scope was the default or a user override, standard, audit date.
2. Scope and limitations.
3. Summary: the hero comes first (verdict headline, findings strip, three-item facts row; see `report-design.md`, no stat tiles), then the range statistics table, Clause 7 tag count table and findings overview table.
4. Change inventory: counts by label, with the full inventory in an appendix when large.
5. Findings: one card per finding using the fields in `finding-template.md`, laid out as described in "Finding card layout" below.
6. Optional low-priority gaps.
7. No documentation update required.
8. Unresolved questions and evidence gaps.
9. Cost of running this audit: baseline, final snapshot, main-session delta, a per-agent table (tokens by type, dollars, tool calls, minutes), the combined total, and caveats.

## Finding card layout

Each finding card has a header (ID, title, impact badge, causality badge) followed by these parts, in order.

### 1. Traceability chain, as boxes

Render `Commit → Code Change → Implemented Behavior → Documentation Section → Audit Finding` as five separate boxes in a row, joined by arrows, with the step name as each box's label. Put one concrete reference in each box: the commit SHA, the code path and symbol with line, the verified behavior in one sentence, the doc file and heading, and the finding ID with outcome.

- Wrap them in an `<ol>` so the order is readable by assistive technology. Arrows are decorative (`aria-hidden`).
- Stack the boxes vertically on narrow screens.
- If a link could not be established, the box says `Gap: <what is missing>`. Do not fill it with an inferred reference.

### 2. Evidence with the actual text

Do not give only a file and line. For every documentation location, show `path:line` and the **verbatim** text at that line. Do the same for the code side: `path:line` plus the verbatim snippet or UI string that proves the behavior.

- Use two labelled blocks side by side or stacked: **Documentation says** and **Implementation does**.
- Copy the text from the source (`git show <ref>:<path>`), do not retype it from memory or paraphrase. Escape HTML. If you truncate, mark it with `…` at the cut and keep the matched phrase.
- When a finding spans several docs (for example a stale phrase repeated in six files), list each location with its own line and verbatim text. Do not collapse them into one summary.
- For an omission, show the doc location searched (path and heading), quote the nearest relevant text (such as the list that lacks the item), and show the code that adds the behavior.

### 3. Clause 7 tags, as bullets

One bullet per assigned characteristic. Each bullet starts with the clause number and name (a button that opens that characteristic's modal), then a single sentence of evidence-based rationale tied to this finding. No run-on paragraph, and no tag without its own rationale.

### 4. Usability impact

A separate line, outside the Clause 7 bullets, with the level and a short reason.

### 5. Suggested fix, as a code diff

For every file that needs a change, show a unified-diff block with the file, the line number and the exact change:

```diff
--- a/packages/docs/docs/example.md
+++ b/packages/docs/docs/example.md
@@ -21,1 +21,1 @@
-This sum can be **Split** by Category, Group, Payee, Account or Month.
+This sum can be **Split** by Category, Group, Payee, Account, Tag or Interval.
```

- The `-` lines are the current text copied verbatim at the audited ref. The `+` lines are the proposed replacement or insertion. Include 1 to 3 unchanged context lines (prefixed with a space) for insertions.
- The hunk header `@@ -a,b +c,d @@` must use the real line numbers at the audited ref.
- One diff block per file. A finding that touches six files gets six blocks, each with its own line number.
- Render in a `<pre><code>`, with the `+` and `-` prefixes always present so meaning does not depend on color. Color may be added as a secondary cue only.
- The proposed text must reflect verified implementation behavior. If part of it cannot be confirmed statically, add a `Needs verification:` line below the diff. Do not put guessed behavior inside the `+` lines.

## Format rules

- Look and layout: follow `references/report-design.md` and inline `references/report.css` verbatim. Do not invent a new style per audit. Check the rendering as that file describes before reporting.
- One self-contained `.html` file: inline CSS, no external fonts, images, scripts or network calls. The only script allowed is the small inline dialog helper from the Clause 7 modal pattern. The report must stay readable with scripts disabled.
- Set `lang`, use landmarks and a heading hierarchy, give tables a `<caption>` and `<th scope>`, and add a contents list that links to each section.
- Do not rely on color alone for severity or causality: use text badges.
- Escape all code, paths and quoted documentation text.
- Include a print stylesheet that avoids breaking cards across pages.
- Name it `doc-audit-report-<from>-<to>.html`, with refs sanitized for file names, and its report data `doc-audit-report-<from>-<to>.json` alongside it.
- Save it in the user's primary working directory, never inside the audited repository, unless the user names a location.
- In chat, give the file path and a short summary. Do not repeat the full report.

## Report builder (use this; do not write a new generator per audit)

`tools/build_report.js` holds the whole page template, the Clause 7 modals, the diff markup and the cost call. Only the findings data changes per audit.

An audit outputs exactly two files, side by side in the user's primary working directory: the **report data** `doc-audit-report-<from>-<to>.json` and the **HTML report** `doc-audit-report-<from>-<to>.html` built from it. Write no other files (no `.js` findings files, no working folders).

1. Write the report data as JSON: `{ "meta": {...}, "findings": [...] }`, using `tools/example.report-data.json` as the model. The schema is in the header comment of `build_report.js`. Set `meta.output` to the HTML name. JSON has no variables, so write repo paths in full.
2. Run, from the project folder (so the cost tracker finds the session): `node <skill>/tools/build_report.js <report-data.json> [output-dir]`. The HTML goes to `meta.outDir`, or else next to the JSON.
3. To change a finding, edit the JSON and run the builder again. The JSON is the source and the HTML is generated from it, so never hand-edit the HTML.
4. Verbatim doc and code quotes, diff `-` lines and line numbers are read from git at `meta.repos.*.ref`. Give line ranges and replacement strings only; do not paste quotes by hand. The builder fails on a bad range, an unmatched replacement, a duplicate ID, or a tag without a rationale.
5. Zero findings is supported (the strip, rail list and overview table are omitted).
