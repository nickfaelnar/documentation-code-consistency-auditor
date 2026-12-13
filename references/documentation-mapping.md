
# Documentation Mapping

## Objective

Find public user documentation that describes, or should reasonably describe, the behavior established during implementation analysis.

## Procedure

0. Search the documentation version that corresponds to the current release (docs at B), as resolved in `release-scope-resolution.md`, not an unrelated working-tree or live copy. Read it with `git show B:<path>` or from the matching versioned folder. For each candidate finding also check docs at A, when available, to decide whether the inconsistency is change-induced or pre-existing.
1. Search the supplied documentation corpus using feature names, user-facing terminology, commands, configuration keys, workflows, error messages, and related concepts.
2. Inspect surrounding sections, prerequisites, examples, warnings, tables, navigation, and cross-references. Do not rely on isolated search snippets.
3. Record the exact documentation file, heading, page, anchor, or other stable location.
4. Compare documented statements with verified implemented behavior.
5. Decide whether the behavior is documented adequately for its intended audience and task.
6. If no relevant content is found, determine whether the behavior is reasonably expected to be documented. Do not automatically classify every undocumented implementation detail as a defect.

## Mapping Outcomes

Use one of the following outcomes:

- **Matched:** Documentation accurately describes the relevant behavior.
- **Inconsistent:** Documentation makes a statement that conflicts with implemented behavior.
- **Missing:** Relevant user-facing information is absent and there is a justified user need for it.
- **Unclear:** Wording is ambiguous or insufficient for the intended user to understand or perform the task.
- **Not applicable:** The change has no meaningful public documentation impact.
- **Unverified:** The available documentation or implementation evidence is insufficient to decide.

## Documentation Mapping Record

| Field | Description |
|---|---|
| Implemented behavior | Verified behavior from implementation analysis |
| Documentation reference | File and exact section/location |
| Documented statement | Relevant text, summarized or briefly quoted |
| Mapping outcome | One of the outcomes above |
| User task/audience | User need affected, if known |
| Evidence | Exact references supporting the comparison |

## Mapping Cautions

- A documentation omission is a finding only when the information is relevant to users and belongs in the documentation.
- Avoid treating a difference in wording as a defect when both descriptions communicate the same behavior.
- Consider whether a section is intentionally scoped to a particular version, platform, role, or configuration.
- Check whether another page or linked reference already provides the information before reporting it as missing.
