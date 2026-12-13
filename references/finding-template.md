
# Finding Template

Use this structure for each validated finding.

Include only fields that can be supported; mark unavailable information explicitly rather than guessing.

## DOC-XXX — [Short descriptive title]

| Field | Value |
|---|---|
| Finding ID | DOC-XXX |
| Severity / priority | [Defined project scale and rationale] |
| Causality | Change-induced / Pre-existing / Unattributed / Unverified |
| Commit | [Commit ID, or N/A with explanation] |
| Changed file | [Repository path, or N/A] |
| Code reference | [Path, symbol, line range] |
| Implemented behavior | [Verified behavior] |
| Documentation reference | [Document path, heading, page, or URL/anchor] |
| Mapping outcome | Inconsistent / Missing / Unclear / other applicable outcome |
| ISO/IEC/IEEE 26514:2022 information-quality attributes | [One or more applicable attributes] |
| Attribute justifications | [Separate evidence-based justification for each assigned attribute] |
| Diagnostic tags | [Optional: clarity, terminology, navigation, completeness, examples, etc.] |
| Usability impact | [High / Medium / Low / None / Unknown, with rationale] |
| Suggested correction | [Specific documentation change grounded in implementation] |
| Validation status | [Validated / Needs further verification] |

### Evidence

- **Commit/diff evidence:** [Precise reference]
- **Implementation evidence:** [Precise path, symbol, and line range]
- **Documentation evidence:** [Precise document file, line and heading, plus the verbatim text at that line. For several locations, list each with its own line and text.]
- **Comparison:** [Explain the exact mismatch, omission, or comprehension problem]

### ISO/IEC/IEEE 26514:2022 Attribute Assessment

A finding may violate multiple information-quality characteristics.

Evaluate each characteristic independently. Include only attributes that are demonstrably affected by the finding.

For each assigned attribute, provide a specific explanation supported by evidence.

| Clause | Attribute | Violation / Evidence |
|---|---|---|
| 7.2 | Correctness | [Explain how the documentation is factually incorrect.] |
| 7.3 | Consistency | [Explain conflicting information, terminology, or presentation.] |
| 7.4 | Comprehensibility | [Explain why the information is difficult to understand or interpret.] |
| 7.5 | Conciseness | [Explain unnecessary wording or repetition that reduces information efficiency.] |
| 7.6 | Minimalism | [Explain unnecessary content that distracts from the user's task.] |
| 7.7 | Accessibility | [Explain barriers that prevent or impair access to the information.] |

Do not assign an attribute merely because it is related to the general nature of the finding. Each assigned attribute must have an evidence-based justification.

### User Impact

[Explain what a user may misunderstand, fail to find, or be unable to do as a result. Avoid claiming impact that the evidence cannot support.]

### Recommended Documentation Change

[Give each change as a unified diff naming the file and line number: `--- a/<path>`, `+++ b/<path>`, `@@ -<line>,<n> +<line>,<n> @@`, then `-` lines copied verbatim from the current text and `+` lines with the proposed text. One diff per file. Do not invent product behavior; put anything unconfirmed in a separate "Needs verification" note, not in the `+` lines.]

---

# Audit Summary Template

## Scope

- Repository and version/commit range:
- Documentation corpus:
- Audit date:
- Scope limitations:

## Summary

- Changes reviewed:
- Changes with potential user-facing impact:
- Findings by priority:
- Findings by ISO information-quality characteristic:
- Unresolved or unverified issues:

## No Documentation Update Required

[List investigated changes that were confirmed to have no meaningful public documentation impact, with brief evidence.]

## Findings Register

[Insert findings using the template above.]

## Method Limitations

[Describe missing history, inaccessible documentation, runtime behavior not verified, or other constraints.]
