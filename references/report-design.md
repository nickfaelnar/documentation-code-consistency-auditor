
# Report Design (HTML look and structure)

## Objective

Every audit report looks and behaves the same way, so readers learn it once. `html-report.md` says **what** the report contains. This file says **how it is laid out and styled**. Use both, every time. Do not restyle per audit.

The reader is a documentation maintainer. Their job is to decide what to fix first, check the evidence, and copy the diff. The design serves that job: verdict first, findings ranked by severity, evidence beside the claim, diffs that look like diffs.

## Use the bundled stylesheet verbatim

- Inline the full contents of `references/report.css` in the report's single `<style>` element. Do not edit, extend or reimplement it per audit. If the design needs to change, change `report.css` (and this file) once, so all future reports stay consistent.
- Keep the `<noscript><style>dialog{display:block;position:static;margin:.5rem 0}</style></noscript>` rule from `html-report.md`.
- No external fonts, images, scripts or network calls. Fonts are system stacks only (serif body, sans for tables and labels, mono for code).
- `report.css` already provides: cool paper palette with a dark scheme that follows the OS setting, skip link, sticky left rail, hero, findings strip, facts row, tables, badges, finding sections, traceability chain, evidence columns, redline diffs, modal styling, mobile layout (rail becomes pills under 60rem), reduced-motion handling and a print stylesheet.

## Page skeleton

```html
<body>
<a class="skip" href="#findings">Skip to findings</a>
<div class="shell">
  <aside class="rail"><nav aria-label="Contents">
    <p>Report</p>
    <ol><li><a href="#scope">Scope and limitations</a></li> … one link per section …</ol>
    <p>Findings</p>
    <ol><li><a href="#DOC-001"><span class="m sev-high" aria-hidden="true"></span>DOC-001<small>High</small></a></li> …</ol>
  </nav></aside>
  <div class="content">
    <header class="hero">
      <h1>…</h1>
      <p class="lede">…</p>
      <ol class="strip" aria-label="Findings, most severe first">
        <li><a class="sev-high" href="#DOC-001"><b>DOC-001</b>Short title<i>High</i></a></li> …
      </ol>
      <dl class="facts"><div><dt>Commits compared</dt><dd>627</dd></div> … </dl>
      <p class="note">Scope, audit date and standard in one sentence.</p>
      <!-- the "Resolved scope" table (code and docs refs for A and B) goes here, still inside the header -->
    </header>
    <main> … sections in the order given by html-report.md … </main>
  </div>
</div>
<script> … the small dialog helper from html-report.md … </script>
</body>
```

Section ids used by the rail: `scope`, `summary`, `inventory`, `findings`, `low`, `nodoc`, `gaps`, `cost`. Finding ids are `DOC-001` and so on, on the `<article>`.

## Hero rules

- **`h1` states the result in plain words**, with the count: "Six places where the docs and Cryptomator 1.19.7 disagree". Name the product and the current release. With no findings: "No documentation inconsistencies found between <A> and <B>". Sentence case, no all-caps labels, no single-word accent.
- **`lede`** (one or two sentences): which finding to fix first and why, in terms of what a user would experience. If there are no findings, say what was checked and what limits the result.
- **Findings strip**: one `<li>` per finding, ordered High, Medium, Low, then by ID. Each shows the ID, a short title (about 8 words) and the severity word. Omit the strip when there are no findings.
- **Facts row**: exactly three `dt`/`dd` pairs: commits compared, files changed, audit cost as an estimate (`$x.xx`). No stat-tile row, no gradients, no big-number decoration.
- The cost figure here comes from `node tools/audit_cost.js final`. State in the cost section that the tracker lags the latest turns.

## Severity, badges and causality

- Severity class on every severity carrier: `sev-high`, `sev-medium`, `sev-low`. Scale: **High** = a reader performing a security or data-safety task is misled; **Medium** = a documented task can fail or a rule is hidden; **Low** = wording or inconsistency with a workaround. State the scale once in the Summary section.
- Severity is never color alone. The rail marker uses shape (square High, circle Medium, triangle Low) beside the word. Badges and strip tiles carry the word.
- Badges: `<span class="badge sev sev-high">Severity: High</span>` for severity. All other badges (causality, outcome, validation) are plain `<span class="badge">…</span>`.
- Finding sections get their top rule color automatically (`.card:has(.badge.sev-…)`).

## Finding section markup

```html
<article class="card" id="DOC-001"><h3>DOC-001: Title</h3>
  <p><span class="badge sev sev-high">Severity: High</span><span class="badge">Change-induced</span><span class="badge">Outcome: Inconsistent</span><span class="badge">Validation: Validated (static)</span></p>
  <h4>Traceability chain</h4>
  <ol class="chain"> five <li><b>Commit</b>…</li> <li><b>Code change</b>…</li> <li><b>Implemented behavior</b>…</li> <li><b>Documentation section</b>…</li> <li><b>Audit finding</b>…</li> </ol>
  <h4>Evidence</h4>
  <div class="cols">
    <div><strong>Documentation says</strong> (<code>path:line</code> at <code>ref</code>)<pre>verbatim text</pre></div>
    <div><strong>Implementation does</strong> (<code>path</code> at <code>ref</code>)<pre>verbatim code with line numbers</pre></div>
  </div>
  <p><strong>Comparison:</strong> …</p>
  <h4>Clause 7 tags</h4> <ul><li><button type="button" data-dialog="c72">7.2 Correctness</button>: one-sentence rationale.</li></ul>
  <p><strong>Usability impact:</strong> …</p>
  <h4>Suggested fix</h4> <pre class="diff">…</pre>
  <p><strong>Needs verification:</strong> …</p>
</article>
```

- The traceability chain is a true sequence, so the numbered markers are correct there. Do not add numbered markers anywhere else.
- A chain step that could not be established says `Gap: <what is missing>`.
- All quoted text is verbatim from `git show <ref>:<path>` and HTML-escaped (`&amp;`, `&lt;`, `&gt;`).

## Diff markup

Render each suggested fix as `<pre class="diff">`, one `<span class="dl …">` per line, **joined with no newline between spans** (the spans are block-level). Classes: `meta` for `---`/`+++`, `hunk` for `@@`, `add` for `+`, `del` for `-`, `ctx` for context. Keep the literal `+`/`-`/space prefix on every line, and use real line numbers in the hunk header. Colors are a secondary cue only.

## Do not

- Do not add stat tiles, card grids with shadows, gradient washes, all-caps eyebrow labels, middle-dot meta strings, or `→` on links.
- Do not add motion beyond what `report.css` has. Smooth scroll is already disabled under reduced motion.
- Do not add scripts other than the dialog helper, and do not require scripts to read the report.
- Do not let body text run wider than about 70 characters (`report.css` handles this for `p` and `li`).

## Verify the rendering before reporting

1. If a browser tool is available (for example Chrome DevTools), open the file by `file://` URL and check at about 1360 px and about 420 px wide: no horizontal overflow (`document.documentElement.scrollWidth <= innerWidth`), the rail becomes pills on narrow screens, and the first screen shows the headline. Scroll to one finding and check the chain, the two evidence columns and the diff. Click a Clause 7 button and confirm its modal opens. Screenshot at least the hero and one finding.
2. If no browser tool is available, check statically and say so in chat: exactly one `<script>`, no `src=`/`href="http`, one `<nav>`, a `class="diff"` block per finding with `+`/`-` prefixes intact, every severity badge has a word, and every Clause 7 count equals the number of IDs listed in its row.
3. Fix what the check shows before reporting. A browser check on the first styled report caught a cramped first table column and a rail that filled the whole first phone screen.

## Working notes (lessons from earlier runs)

- Python may not be installed. Use Node for any one-off transform, run inline with `node -e`. The audit's only files are the report JSON and HTML: leave no helper, script or findings files behind.
- Run `tools/audit_cost.js` from the project's working directory. Run from the skill directory it cannot find the session transcript and fails.
- Save the report in the user's primary working directory, outside the audited repositories, named `doc-audit-report-<from>-<to>.html`.
- Run `audit_cost.js baseline` from the project folder too. Run from the skill folder, it attaches the baseline to whichever session last wrote a transcript under the skill's project dir, which may be an unrelated session.
- If the tracker has no snapshot for the session, `final` reports $0. Report that as "not measured" and do not patch the HTML by hand. Fix the cause and rebuild instead.
