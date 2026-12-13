
# Release Scope Resolution

## Objective

Decide what to audit before any analysis starts. **The default scope is the previous release of the project repository versus the current release, checked against the documentation versions that correspond to those two releases.**

An explicit user instruction (commit range, commits, branches, specific versions) always overrides the default. Otherwise, resolve scope with this procedure and do not ask the user to pick a baseline.

## Definitions

- **Current release (B):** the latest released version of the code repository.
- **Previous release (A):** the release immediately before B.
- **Audit range:** `A..B`. Every `A..B` in the other references means this range.
- **Docs at B:** the documentation version that describes release B. This is what gets audited.
- **Docs at A:** the documentation version that described release A. Used only as a comparison point to separate change-induced from pre-existing issues.

## Procedure

### 1. Resolve the code releases (A and B)

Try in this order and use the first that gives an unambiguous answer:

1. Release tags, version-sorted, excluding pre-releases unless the project only has pre-releases:
   `git tag --list --sort=-v:refname` (check the project's tag convention: `v1.2.3`, `1.2.3`, `release-1.2.3`, or `<pkg>@1.2.3` in monorepos).
2. Hosted releases, if a remote is configured and `gh` is usable: `gh release list --limit 5`.
3. Version fields or changelog headings (`package.json`, `pyproject.toml`, `CHANGELOG.md`, release notes) mapped to the commits that set them: `git log -S'<version>' -- <file>`.
4. Release branches (`release/*`, `v*.x`).

Then:

- B = the newest release. If `HEAD` is ahead of B, say so and note the unreleased commits are out of scope unless the user asks for them.
- A = the next-newest release on the same release line (ancestor of B). Confirm with `git merge-base --is-ancestor A B`.
- Record for each ref: name, full SHA, date (`git log -1 --format='%H %ad' --date=short <ref>`).
- Monorepos: pick the tag series for the package that the documentation covers. If several series exist and the docs corpus does not identify one, state the ambiguity and choose the series that matches the docs, or ask.
- Patch releases: use the immediately previous tag by default. If the user says "minor" or "major" release, compare against the previous minor or major instead.

### 2. Resolve the documentation versions (docs at A and docs at B)

Find the documentation that corresponds to each release, in this order:

1. **Same repository:** docs live in the code repository, so `git show A:<docs-path>` and `git show B:<docs-path>` are the two versions. Read docs at B from the tag, not from the working tree, unless HEAD equals B.
2. **Separate docs repository, matching tags:** use the docs tag or branch with the same version (for example `v1.2.3`, `1.2`, `release-1.2`).
3. **Versioned docs site or folder:** `versioned_docs/version-1.2/`, `docs/1.2/`, `/en/1.2/`, `/v1.2/`. Choose the folder for B, and for A.
4. **Unversioned docs repository:** no tags correspond to releases. Map by date: the last docs commit on or before B's release date (and A's), using `git log -1 --before='<B date>' --format='%H %ad' --date=short`. Allow for docs that ship slightly after the code (check a few days after the release date) and state the choice and its uncertainty.
5. **Single live docs set:** only the current docs exist. Use them as docs at B, treat docs at A as unavailable, and record that change-induced and pre-existing issues cannot be separated by docs history.

Record the mapping explicitly:

| | Code | Docs |
|---|---|---|
| Previous release (A) | tag, SHA, date | ref/folder/commit, how it was matched |
| Current release (B) | tag, SHA, date | ref/folder/commit, how it was matched |

If docs for B do not exist yet (docs lag the release), audit the newest available docs, say which commit or date they correspond to, and list the lag as a scope limitation. Do not treat missing coverage of changes made after those docs as proof of a defect without noting the lag.

### 3. Handle fallbacks explicitly

| Situation | Action |
|---|---|
| Only one release or tag exists | Use the repository's first commit (or root) as A. State that the whole history up to B is in scope, and that the range is large. |
| No tags or releases | State it as a scope limitation. Use the version fields or changelog to infer boundaries. If none, ask the user for a baseline. Do not guess one. |
| A is not an ancestor of B (diverged lines) | Use `git merge-base A B` as the baseline and say so. |
| Shallow clone | Run `git fetch --tags --unshallow` (or `--deepen`) if allowed. Otherwise state the limit. |
| Range is very large (for example a major release) | Keep the range, but triage by user-facing relevance and use release notes or the changelog as an index. State which areas were sampled. |
| User supplies a range, commits or versions | Use theirs. Still resolve and record the docs versions that match it. |

### 4. State the resolved scope before continuing

Before commit analysis, state in chat (and later in the report header and "Scope and limitations"):

- Previous release and current release (tags, SHAs, dates), and that this is the default scope or a user override.
- The docs version used for each, and how it was matched.
- Any commits after B that are out of scope.
- Any fallback used or limitation.

## How the two doc versions are used

- **Audit target:** docs at B against the implementation at B.
- **Change-induced vs pre-existing:** for each candidate finding, check docs at A against the code at A.
  - Docs at A matched the code at A, and docs at B no longer matches the code at B: **change-induced** (the release changed the behavior and the docs did not follow).
  - Docs at A already disagreed with the code at A on the same point: **pre-existing**. Say so and do not attribute it to a commit in the range.
  - Docs changed between A and B but still disagree with B: note that the docs were touched and still missed the behavior.
  - Docs at A unavailable: classify as **unattributed** or **unverified** as appropriate, and note the missing evidence.
- **Docs already updated in range:** a change in `A..B` whose docs were updated in the same range, and the docs now match B, is "no documentation update required". List it in that section rather than reporting it.
- Release notes and changelog entries in the range are leads, like commit messages. Verify against the code before relying on them.
