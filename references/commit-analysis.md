
# Commit Analysis

## Objective

Identify changes that may affect public user documentation.

Commits are investigation leads, not authoritative descriptions of implemented behavior.

## Procedure

0. Use the audit range resolved in `release-scope-resolution.md` (default: previous release `A` to current release `B`, i.e. `A..B`) unless the user supplied a range or commits. Enumerate its commits with `git log --no-merges A..B`.
1. Record the commit identifier(s), range, parent/baseline where known, and relevant dates. For the default scope, record both release tags with SHAs and dates. Use release notes or the changelog for `A..B` as an index of leads, not as evidence.
2. Inspect the diff, not only the commit message.
3. Inventory added, modified, renamed, and deleted files.
4. Identify affected components, commands, endpoints, configuration options, workflows, defaults, validation rules, error behavior, permissions, and user-visible outputs.
5. Note changes that appear internal or non-user-facing.
6. Follow relevant changes across call sites, configuration, tests, and dependencies where needed to understand their scope.
7. Record uncertainty and any unavailable history or missing context.

## Change Inventory

For each relevant change, record:

| Field | Description |
|---|---|
| Commit | Full or unambiguous commit identifier |
| Changed file | Repository path |
| Change summary | What the diff changes |
| Affected symbol | Function, class, endpoint, option, or other code reference |
| Potential user-facing effect | Hypothesized effect to verify in implementation |
| Initial documentation relevance | Likely, unlikely, or uncertain |
| Evidence | Diff/path/line references |

## Important Distinctions

- A renamed internal method does not necessarily require a documentation update.
- A changed default, command syntax, configuration key, permission, workflow, error condition, or user-visible output may require one.
- A commit message saying "fix documentation" or "change behavior" is not proof of what the software does.
- If the commit range is incomplete, state that the audit may not identify all changes responsible for a pre-existing documentation discrepancy.

## Output

Produce a change inventory for the implementation-analysis stage.

Mark each change as:

- **Potentially user-facing**
- **Apparently internal**
- **Unclear — further inspection required**
