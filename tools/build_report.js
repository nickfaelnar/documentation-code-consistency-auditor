#!/usr/bin/env node
/*
 * Generic builder for the documentation-code consistency audit HTML report.
 *
 *   node build_report.js <report-data.json> [output-dir]
 *
 * The builder holds the template only. Everything that changes per audit (scope, findings, prose
 * sections) lives in the report data file, a JSON object { meta, findings }. An audit outputs two files:
 * that JSON and the self-contained HTML built from it. See example.report-data.json. Verbatim quotes, diff
 * "-" lines and line numbers are read from git at the audited refs, so they cannot drift from the source.
 *
 * meta (all strings may contain HTML unless noted):
 *   title            <title> text (plain)
 *   h1, lede, note   hero text
 *   output           output file name
 *   outDir           optional output directory (default: the findings file's folder)
 *   repos            { code: { path, ref, short }, docs: { path, ref, short } }   audited ref + short SHA shown in evidence
 *   scopeTable       [ [label, codeHtml, docsHtml], ... ]       "Resolved scope" table in the hero
 *   facts            [ [dt, dd], [dt, dd] ]                     first two hero facts; the third (cost) is added
 *   scopeBullets     [html]                                     "Scope and limitations"
 *   summaryNote      html appended to the severity summary sentence (optional)
 *   rangeCaption     caption of the range statistics table
 *   rangeStats       [ [label, codeHtml, docsHtml] | [label, bothHtml] ]
 *   inventory        { caption, head: [..], rows: [[..]], after: html }   first cell of each row is a row header
 *   lowGaps, noUpdate, gaps   [html] lists for those sections
 *   baselineAt       text, when the cost baseline was taken
 *
 * findings[]: { id, sev:'High'|'Medium'|'Low', short, title, cause, outcome,
 *   commit, change, behav, doc            traceability boxes (html; start with "Gap:" if a link is missing)
 *   docs:  [[file, from, to], ...]        verbatim docs evidence at repos.docs.ref
 *   code:  [[file, from, to], ...]        verbatim code evidence at repos.code.ref (may be empty)
 *   extraCode: { label, flags, pattern, paths, exclude? }   optional "git grep" evidence block
 *   cmp, usab, verify                     html
 *   tags:  [[ '7.2', 'rationale' ], ...]
 *   fix:   [ { file, from, to, new:[lines] }            replace docs lines from..to with new lines
 *          | { file, line, replace:[[old, new], ...] } ]   edit one docs line by string replacement
 * }
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const specPath = process.argv[2];
if (!specPath || !/\.json$/i.test(specPath)) { console.error('usage: node build_report.js <report-data.json> [output-dir]'); process.exit(1); }
const SPEC = JSON.parse(fs.readFileSync(specPath, 'utf8'));
if (!SPEC.meta || !Array.isArray(SPEC.findings)) { console.error(`${specPath}: expected { "meta": {...}, "findings": [...] }`); process.exit(1); }
const M = SPEC.meta, F = SPEC.findings;
const SKILL = process.env.AUDIT_SKILL_DIR || path.resolve(__dirname, '..');
const CSS = fs.readFileSync(SKILL + '/references/report.css', 'utf8');

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fail = msg => { throw new Error(msg); };

const CL = {
  '7.2': ['c72', '7.2 Correctness', 'The documentation states behavior, facts, procedures or values accurately. Violated when a statement is wrong or no longer true.'],
  '7.3': ['c73', '7.3 Consistency', 'The documentation does not conflict with itself, and uses terminology, presentation and conventions consistently. Violated when two places disagree.'],
  '7.4': ['c74', '7.4 Comprehensibility', 'The intended audience can understand and interpret the information. Violated when it is ambiguous, confusing or hard to follow.'],
  '7.5': ['c75', '7.5 Conciseness', 'The documentation avoids unnecessary wording or repetition that makes it less efficient to use.'],
  '7.6': ['c76', '7.6 Minimalism', 'The documentation includes only what the user needs for their task. Violated by extra or obsolete content that distracts.'],
  '7.7': ['c77', '7.7 Accessibility', 'The information can be reached and used by all users, including those with accessibility needs. Violated by barriers to access.'],
};
const SEV = { High: 0, Medium: 1, Low: 2 };
const SCALE = '<strong>High</strong> means a reader doing a security or data-safety task is misled; <strong>Medium</strong> means a documented task can fail or a rule is hidden; <strong>Low</strong> means wording or inconsistency with a workaround.';

// ---- git access -------------------------------------------------------------------------
const R = M.repos;
const cache = {};
const gitLines = (which, file) => {
  const r = R[which], k = which + file;
  cache[k] = cache[k] || execSync(`git -C "${r.path}" show ${r.ref}:${file}`, { encoding: 'utf8' }).split(/\r?\n/);
  return cache[k];
};
const lines = (which, file, a, b) => {
  const out = gitLines(which, file).slice(a - 1, b);
  if (!out.length || out.length < b - a + 1) fail(`line range ${file}:${a}-${b} is outside the file at ${R[which].ref}`);
  return out;
};
const show = (which, file, a, b) => esc(lines(which, file, a, b).map((l, i) => `${a + i}: ${l}`).join('\n'));
const range = (file, a, b) => `${file}:${a}${b > a ? '-' + b : ''}`;
const grepBlock = g => {
  try {
    const out = execSync(`git -C "${R.code.path}" grep ${g.flags} "${g.pattern}" ${R.code.ref} -- ${g.paths}`, { encoding: 'utf8' });
    const ex = g.exclude ? new RegExp(g.exclude) : null;
    const kept = out.trim().split('\n').map(s => s.replace(R.code.ref + ':', '')).filter(l => !(ex && ex.test(l)));
    return kept.join('\n') || '(no matches)';
  } catch (e) { return '(no matches)'; }
};

// ---- diff rendering ---------------------------------------------------------------------
const sp = (c, t) => `<span class="dl ${c}">${esc(t)}</span>`;
const fixHtml = f => {
  if (!Array.isArray(f.fix) || !f.fix.length) fail(`${f.id}: fix must be a non-empty array`);
  return f.fix.map(x => {
    let from, to, neu;
    if (x.line) {
      from = to = x.line;
      neu = [x.replace.reduce((s, [a, b]) => { if (!s.includes(a)) fail(`${f.id}: "${a}" not found in ${x.file}:${x.line}`); return s.replace(a, b); }, lines('docs', x.file, x.line, x.line)[0])];
    } else { from = x.from; to = x.to; neu = x.new; }
    const old = lines('docs', x.file, from, to);
    return `<p><code>${x.file}</code>, line${to > from ? 's' : ''} ${from}${to > from ? '-' + to : ''}</p><pre class="diff">` +
      sp('meta', `--- a/${x.file}`) + sp('meta', `+++ b/${x.file}`) + sp('hunk', `@@ -${from},${old.length} +${from},${neu.length} @@`) +
      old.map(l => sp('del', '-' + l)).join('') + neu.map(l => sp('add', '+' + l)).join('') + '</pre>';
  }).join('');
};

// ---- validation and derived data --------------------------------------------------------
const ids = new Set();
F.forEach(f => {
  if (ids.has(f.id)) fail('duplicate id ' + f.id); ids.add(f.id);
  if (!(f.sev in SEV)) fail(`${f.id}: bad severity ${f.sev}`);
  if (!f.tags || !f.tags.length) fail(`${f.id}: needs at least one Clause 7 tag (or remove the finding)`);
  f.tags.forEach(t => { if (!CL[t[0]]) fail(`${f.id}: bad clause ${t[0]}`); if (!t[1]) fail(`${f.id}: tag ${t[0]} needs a rationale`); });
});
const sorted = [...F].sort((a, b) => SEV[a.sev] - SEV[b.sev] || a.id.localeCompare(b.id));
const tagIds = {}; F.forEach(f => f.tags.forEach(t => (tagIds[t[0]] = tagIds[t[0]] || []).push(f.id)));
const nAssign = Object.values(tagIds).reduce((a, b) => a + b.length, 0);
const bySev = s => F.filter(f => f.sev === s).length;
const sc = s => 'sev-' + s.toLowerCase();
const btn = c => `<button type="button" data-dialog="${CL[c][0]}">${CL[c][1]}</button>`;

const cost = JSON.parse(execSync(`node "${SKILL}/tools/audit_cost.js" final`, { cwd: process.cwd(), encoding: 'utf8' }));
const usd = n => '$' + n.toFixed(2), num = n => n.toLocaleString('en-US');
const mc = cost.main, dt = mc.deltaTokens;

// ---- markup -----------------------------------------------------------------------------
const card = f => {
  const chain = [['Commit', f.commit], ['Code change', f.change], ['Implemented behavior', f.behav], ['Documentation section', f.doc], ['Audit finding', `${f.id}: ${f.outcome}`]];
  const dtxt = f.docs.map(([p, a, b]) => `<div><strong>${range(p, a, b)}</strong><pre>${show('docs', p, a, b)}</pre></div>`).join('');
  let ctxt = (f.code || []).map(([p, a, b]) => `<div><strong>${range(p, a, b)}</strong><pre>${show('code', p, a, b)}</pre></div>`).join('');
  if (f.extraCode) ctxt += `<div><strong>${f.extraCode.label}</strong><pre>${esc(grepBlock(f.extraCode))}</pre></div>`;
  if (!ctxt) ctxt = '<div><strong>No implementation involved</strong><pre>Gap: this finding is internal to the documentation set.</pre></div>';
  return `<article class="card" id="${f.id}"><h3>${f.id}: ${esc(f.title)}</h3>
<p><span class="badge sev ${sc(f.sev)}">Severity: ${f.sev}</span><span class="badge">${f.cause}</span><span class="badge">Outcome: ${f.outcome}</span><span class="badge">Validation: ${f.validation || 'Validated (static)'}</span></p>
<h4>Traceability chain</h4><ol class="chain">${chain.map(([l, t]) => `<li><b>${l}</b>${t}</li>`).join('')}</ol>
<h4>Evidence</h4>
<p><strong>Documentation says</strong> (docs repo at <code>${R.docs.ref}</code>, commit <code>${R.docs.short}</code>)</p><div class="cols">${dtxt}</div>
<p><strong>Implementation does</strong> (app repo at <code>${R.code.ref}</code>, commit <code>${R.code.short}</code>)</p><div class="cols">${ctxt}</div>
<p><strong>Comparison:</strong> ${f.cmp}</p>
<h4>Clause 7 tags</h4><ul>${f.tags.map(([c, r]) => `<li>${btn(c)}: ${r}</li>`).join('')}</ul>
<p><strong>Usability impact:</strong> ${f.usab}</p>
<h4>Suggested fix</h4>${fixHtml(f)}
<p><strong>Needs verification:</strong> ${f.verify}</p></article>`;
};
const table = (caption, head, rows) => `<table><caption>${caption}</caption><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
const dialogs = Object.entries(CL).map(([c, [id, name, txt]]) => `<dialog id="${id}" aria-labelledby="${id}-t"><h3 id="${id}-t">${name}</h3><p>${txt}</p><p>Findings: ${(tagIds[c] || []).join(', ') || 'none'}</p><form method="dialog"><button>Close</button></form></dialog>`).join('\n');
const tagRows = Object.keys(CL).map(c => `<tr><th scope="row">${c}</th><td>${btn(c)}</td><td>${(tagIds[c] || []).length}</td><td>${(tagIds[c] || []).join(', ')}</td></tr>`).join('') + '<tr><th scope="row">none</th><td>No Clause 7 tag supported</td><td>0</td><td></td></tr>';
const overview = sorted.map(f => `<tr><th scope="row"><a href="#${f.id}">${f.id}</a></th><td>${esc(f.title)}</td><td>${f.sev}</td><td>${f.cause}</td><td>${f.outcome}</td><td>${f.tags.map(t => t[0]).join(', ')}</td></tr>`).join('');
const statRows = M.rangeStats.map(r => r.length === 2 ? `<tr><th scope="row">${r[0]}</th><td colspan="2">${r[1]}</td></tr>` : `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');
const inv = M.inventory;
const invRows = inv.rows.map(r => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map(c => `<td>${c}</td>`).join('')}</tr>`).join('');
const li = a => a.map(x => `<li>${x}</li>`).join('');
const n = F.length;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(M.title)}</title>
<style>${CSS}</style>
<noscript><style>dialog{display:block;position:static;margin:.5rem 0}</style></noscript>
</head><body>
<a class="skip" href="#findings">Skip to findings</a>
<div class="shell">
<aside class="rail"><nav aria-label="Contents">
<p>Report</p>
<ol><li><a href="#scope">Scope and limitations</a></li><li><a href="#summary">Summary</a></li><li><a href="#inventory">Change inventory</a></li><li><a href="#findings">Findings</a></li><li><a href="#low">Low-priority gaps</a></li><li><a href="#nodoc">No update required</a></li><li><a href="#gaps">Unresolved questions</a></li><li><a href="#cost">Cost of this audit</a></li></ol>
${n ? `<p>Findings</p>
<ol>${sorted.map(f => `<li><a href="#${f.id}"><span class="m ${sc(f.sev)}" aria-hidden="true"></span>${f.id}<small>${f.sev}</small></a></li>`).join('')}</ol>` : ''}
</nav></aside>
<div class="content">
<header class="hero">
<h1>${M.h1}</h1>
<p class="lede">${M.lede}</p>
${n ? `<ol class="strip" aria-label="Findings, most severe first">${sorted.map(f => `<li><a class="${sc(f.sev)}" href="#${f.id}"><b>${f.id}</b>${esc(f.short)}<i>${f.sev}</i></a></li>`).join('')}</ol>` : ''}
<dl class="facts">${M.facts.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}<div><dt>Audit cost (estimate)</dt><dd>${usd(mc.deltaUsd)}</dd></div></dl>
<p class="note">${M.note}</p>
${table('Resolved scope', ['Release', 'Code (booktracker-app)', 'Docs (booktracker-docs)'], M.scopeTable.map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join(''))}
</header>
<main>
<section id="scope"><h2>Scope and limitations</h2>
<ul>
${li(M.scopeBullets)}
</ul></section>
<section id="summary"><h2>Summary</h2>
<p>${n} finding${n === 1 ? '' : 's'}: ${bySev('High')} High, ${bySev('Medium')} Medium, ${bySev('Low')} Low.${M.summaryNote ? ' ' + M.summaryNote : ''} Scale: ${SCALE}</p>
${table(M.rangeCaption, ['Statistic', 'Code repo', 'Docs repo'], statRows)}
${table(`Clause 7 tag counts (${n} finding${n === 1 ? '' : 's'}, ${nAssign} tag assignment${nAssign === 1 ? '' : 's'})`, ['Clause', 'Characteristic', 'Findings tagged', 'Finding IDs'], tagRows)}
${n ? table('Findings overview', ['ID', 'Title', 'Severity', 'Causality', 'Outcome', 'Clause 7'], overview) : ''}
</section>
<section id="inventory"><h2>Change inventory</h2>
${table(inv.caption, inv.head, invRows)}
${inv.after || ''}</section>
<section id="findings"><h2>Findings</h2>
${n ? sorted.map(card).join('\n') : '<p>None. No documentation statement was found to be inaccurate, inconsistent, unclear or missing something a user needs, within the limits above.</p>'}
</section>
<section id="low"><h2>Low-priority gaps (not registered as findings)</h2>
<ul>
${li(M.lowGaps)}
</ul></section>
<section id="nodoc"><h2>No documentation update required</h2>
<ul>
${li(M.noUpdate)}
</ul></section>
<section id="gaps"><h2>Unresolved questions and evidence gaps</h2>
<ul>
${li(M.gaps)}
</ul></section>
<section id="cost"><h2>Cost of running this audit</h2>
${table('Estimated cost (estimates, not billing)', ['Item', 'Value'], `<tr><th scope="row">Baseline (taken at the start of this audit)</th><td>${usd(mc.baselineUsd)} at ${M.baselineAt}</td></tr>
<tr><th scope="row">Snapshot (<code>audit_cost.js final</code>), as of ${mc.asOf}</th><td>${usd(mc.latestUsd)}</td></tr>
<tr><th scope="row">Main-session delta</th><td>${usd(mc.deltaUsd)}; tokens: input ${num(dt.input)}, output ${num(dt.output)}, cache write ${num(dt.cacheWrite)}, cache read ${num(dt.cacheRead)}</td></tr>
${(cost.agents && cost.agents.length) ? `<tr><th scope="row">Subagents</th><td>${usd(cost.agentsUsd)} across ${cost.agents.length} agent(s)</td></tr>` : '<tr><th scope="row">Subagents</th><td>None spawned: $0.00</td></tr>'}
<tr><th scope="row">Total</th><td>${usd(cost.totalUsd)}</td></tr>`)}
<p>The tracker lags the latest turns. ${mc.deltaUsd === 0 ? 'It had not recorded any turn of this audit when the report was built, so the true cost is higher than shown and was not measured.' : 'The figure is slightly understated.'} Earlier audits in this session are not included, because the baseline was reset for this one.</p></section>
</main></div></div>
${dialogs}
<script>
document.querySelectorAll('[data-dialog]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.dialog).showModal()));
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close();}));
</script>
</body></html>`;

const outDir = process.argv[3] || M.outDir || path.dirname(path.resolve(specPath));
const out = path.join(outDir, M.output);
fs.writeFileSync(out, html);
console.log(out, html.length, 'bytes');
console.log('findings', n, '| tags', JSON.stringify(Object.fromEntries(Object.entries(tagIds).map(([k, v]) => [k, v.length]))), '| assignments', nAssign);
