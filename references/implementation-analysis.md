
# Implementation Analysis

## Objective

Establish what the current software actually does for each potentially user-facing change identified during commit analysis.

## Procedure

1. Inspect the current version of the relevant source files.
2. Trace the changed code through relevant callers, callees, configuration, feature flags, validation, authorization, error handling, and dependencies.
3. Check tests as supporting evidence of intended or exercised behavior; do not assume tests cover every behavior.
4. Determine observable behavior, including applicable inputs, outputs, defaults, constraints, side effects, and failure cases.
5. Compare the current implementation with the changed implementation when necessary to understand what changed.
6. Record the exact code paths and evidence supporting each behavioral conclusion.
7. Identify behavior that cannot be established statically and would require execution or confirmation.

## Evidence Hierarchy

Use the following as evidence of actual behavior:

1. Current executable implementation and effective configuration.
2. Relevant call paths and dependency behavior, where inspected.
3. Tests and executable examples as corroborating evidence.

Commit messages, comments, design notes, and existing documentation can provide context but must not override contradictory implementation evidence.

## Implementation Record

For each potentially relevant change, record:

| Field | Description |
|---|---|
| Commit/change | Related commit and diff |
| Current code reference | Path, symbol, and line range where available |
| Execution path | Relevant call chain or configuration path |
| Implemented behavior | Plain-language description of actual behavior |
| Conditions | Defaults, constraints, flags, permissions, or edge cases |
| Evidence strength | Direct, corroborated, or uncertain |
| Open questions | Behavior that needs runtime or domain confirmation |

## Output

Provide a concise implementation-behavior statement suitable for mapping to public documentation.

Do not proceed as if a hypothesized behavior were confirmed when the evidence is incomplete.
