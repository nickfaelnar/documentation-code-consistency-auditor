#!/usr/bin/env node
// Tracks the cost of one audit run: main session (from the ECC cost-tracker log)
// plus every subagent (priced from its own transcript, which the tracker does NOT cover).
//
//   node audit_cost.js baseline   # run first, before any audit work
//   node audit_cost.js final      # run just before writing the report
//
// Options: --session-id <id>  --project-dir <dir under ~/.claude/projects>
// Rates mirror ECC cost-tracker.js RATE_TABLE (USD per 1M tokens). Update them if prices change.
// shortcut: Opus/Haiku long-context tiers are not modelled, upgrade if those models are used.

const fs = require('fs');
const os = require('os');
const path = require('path');

const RATES = {
  haiku55:  { in: 0.10, out: 0.5,  cw: 0.125, cr: 0.01 },
  haiku:    { in: 1.00, out: 5.0,  cw: 1.25,  cr: 0.10 },
  sonnet55: { in: 2.00, out: 10.0, cw: 2.50,  cr: 0.10 },
  sonnet5:  { in: 2.00, out: 10.0, cw: 2.50,  cr: 0.20 },
  sonnet:   { in: 3.00, out: 15.0, cw: 3.75,  cr: 0.30 },
  opus55:   { in: 4.00, out: 20.0, cw: 5.00,  cr: 0.20 },
  opus:     { in: 5.00, out: 25.0, cw: 6.25,  cr: 0.50 },
  fable:    { in: 10.0, out: 50.0, cw: 12.5,  cr: 1.00 },
};
function rateFor(model = '') {
  const m = model.toLowerCase();
  if (/haiku-5-5/.test(m)) return ['haiku55', RATES.haiku55];
  if (m.includes('haiku')) return ['haiku', RATES.haiku];
  if (/sonnet-5-5/.test(m)) return ['sonnet55', RATES.sonnet55];
  if (/sonnet-5/.test(m)) return ['sonnet5', RATES.sonnet5];
  if (/opus-5-5/.test(m)) return ['opus55', RATES.opus55];
  if (m.includes('opus')) return ['opus', RATES.opus];
  if (m.includes('fable')) return ['fable', RATES.fable];
  return ['sonnet(default)', RATES.sonnet];
}

const args = process.argv.slice(2);
const cmd = args[0];
const opt = n => { const i = args.indexOf('--' + n); return i > -1 ? args[i + 1] : undefined; };
const home = os.homedir();
const projectDirName = opt('project-dir') || process.cwd().replace(/[^A-Za-z0-9]/g, '-');
const projectDir = path.join(home, '.claude', 'projects', projectDirName);
const metrics = path.join(home, '.claude', 'metrics');

function currentSessionId() {
  if (opt('session-id')) return opt('session-id');
  const files = fs.readdirSync(projectDir).filter(f => f.endsWith('.jsonl'))
    .map(f => ({ f, t: fs.statSync(path.join(projectDir, f)).mtimeMs })).sort((a, b) => b.t - a.t);
  if (!files.length) throw new Error('no transcripts in ' + projectDir);
  return files[0].f.replace(/\.jsonl$/, '');
}

function latestSnapshot(sessionId) {
  const log = path.join(metrics, 'costs.jsonl');
  const zero = { timestamp: null, estimated_cost_usd: 0, input_tokens: 0, output_tokens: 0, cache_write_tokens: 0, cache_read_tokens: 0 };
  if (!fs.existsSync(log)) return zero;
  let last = null;
  for (const l of fs.readFileSync(log, 'utf8').split('\n')) {
    if (!l.includes(sessionId)) continue;
    try { const o = JSON.parse(l); if (o.session_id === sessionId) last = o; } catch { /* skip bad line */ }
  }
  if (!last) return zero;
  const { timestamp, estimated_cost_usd, input_tokens, output_tokens, cache_write_tokens, cache_read_tokens } = last;
  return { timestamp, estimated_cost_usd, input_tokens, output_tokens, cache_write_tokens, cache_read_tokens };
}

function agentIds(sessionId) {
  const dir = path.join(projectDir, sessionId, 'subagents');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => /^agent-.*\.jsonl$/.test(f)).map(f => f.replace(/^agent-|\.jsonl$/g, ''));
}

// A message's usage is repeated once per content block, so keep the last entry per message.id.
function priceAgent(sessionId, id) {
  const dir = path.join(projectDir, sessionId, 'subagents');
  const byMsg = new Map();
  let first = null, lastTs = null, tools = 0;
  for (const l of fs.readFileSync(path.join(dir, `agent-${id}.jsonl`), 'utf8').split('\n')) {
    if (!l.trim()) continue;
    let o; try { o = JSON.parse(l); } catch { continue; }
    if (o.timestamp) { first = first || o.timestamp; lastTs = o.timestamp; }
    const m = o.message;
    if (m && Array.isArray(m.content)) tools += m.content.filter(c => c.type === 'tool_use').length;
    if (m && m.usage) byMsg.set(m.id || o.uuid, m);
  }
  const t = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0, usd: 0 };
  const models = new Set();
  for (const m of byMsg.values()) {
    const u = m.usage; const [name, r] = rateFor(m.model); models.add(name);
    const i = u.input_tokens || 0, o = u.output_tokens || 0, cw = u.cache_creation_input_tokens || 0, cr = u.cache_read_input_tokens || 0;
    t.input += i; t.output += o; t.cacheWrite += cw; t.cacheRead += cr;
    t.usd += (i * r.in + o * r.out + cw * r.cw + cr * r.cr) / 1e6;
  }
  let desc = ''; try { desc = JSON.parse(fs.readFileSync(path.join(dir, `agent-${id}.meta.json`), 'utf8')).description || ''; } catch { /* no meta */ }
  return { agentId: id, description: desc, models: [...models], toolCalls: tools,
    minutes: first && lastTs ? +((Date.parse(lastTs) - Date.parse(first)) / 60000).toFixed(1) : null, ...t, usd: +t.usd.toFixed(6) };
}

const sessionId = currentSessionId();
const baseFile = path.join(metrics, `audit-baseline-${sessionId}.json`);

if (cmd === 'baseline') {
  const snap = latestSnapshot(sessionId);
  const base = { sessionId, recordedAt: new Date().toISOString(), main: snap, existingAgents: agentIds(sessionId) };
  fs.writeFileSync(baseFile, JSON.stringify(base, null, 2));
  console.log(`Cost baseline: $${snap.estimated_cost_usd.toFixed(6)} at ${snap.timestamp || 'session start (no snapshot yet)'}`);
  console.log(JSON.stringify(base));
} else if (cmd === 'final') {
  let base = null, warning = null;
  if (fs.existsSync(baseFile)) base = JSON.parse(fs.readFileSync(baseFile, 'utf8'));
  else warning = 'No baseline file found: baseline treated as $0 and every agent in this session is counted.';
  const snap = latestSnapshot(sessionId);
  const b = base ? base.main : { estimated_cost_usd: 0, input_tokens: 0, output_tokens: 0, cache_write_tokens: 0, cache_read_tokens: 0 };
  const skip = new Set(base ? base.existingAgents : []);
  const agents = agentIds(sessionId).filter(id => !skip.has(id)).map(id => priceAgent(sessionId, id));
  const agentUsd = agents.reduce((s, a) => s + a.usd, 0);
  const mainDelta = snap.estimated_cost_usd - b.estimated_cost_usd;
  const out = {
    sessionId, warning,
    main: { baselineUsd: b.estimated_cost_usd, latestUsd: snap.estimated_cost_usd, asOf: snap.timestamp, deltaUsd: +mainDelta.toFixed(6),
      deltaTokens: { input: snap.input_tokens - b.input_tokens, output: snap.output_tokens - b.output_tokens,
        cacheWrite: snap.cache_write_tokens - b.cache_write_tokens, cacheRead: snap.cache_read_tokens - b.cache_read_tokens } },
    agents, agentsUsd: +agentUsd.toFixed(6), totalUsd: +(mainDelta + agentUsd).toFixed(6),
    note: 'Main figure is the tracker snapshot (lags the latest turns, excludes agents). Agent figures are priced from agent transcripts with the tracker rate table. Estimates, not billing.',
  };
  console.log(JSON.stringify(out, null, 2));
} else {
  console.error('usage: node audit_cost.js baseline|final [--session-id ID] [--project-dir NAME]');
  process.exit(2);
}
