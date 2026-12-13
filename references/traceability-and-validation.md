
# Traceability and Finding Validation

## Objective

Ensure that every reported finding is supported by a verifiable chain from the investigated change to the actual implementation and the affected public documentation.

## Required Traceability Chain

`Commit → Code Change → Implemented Behavior → Documentation Section → Audit Finding`

For each link, record a concrete reference.

If a link cannot be established, identify the gap rather than inventing a relationship.

## Validation Procedure

Before reporting a finding:

1. **Commit validation:** Confirm the commit identifier and changed path exist in the inspected repository history.
2. **Code validation:** Confirm the cited symbol/path exists and supports the stated implemented behavior.
3. **Behavior validation:** Check relevant conditions, defaults, call paths, and configuration so the finding does not rely on an incomplete reading of one code fragment.
4. **Documentation validation:** Confirm the cited document and section exist and that the quoted or summarized content is represented accurately.
5. **Discrepancy validation:** Explain precisely how the documentation differs from, omits, or inadequately communicates the verified behavior.
6. **Causality validation:** Determine whether the issue was introduced by the investigated change or existed before it. Do not attribute a pre-existing issue to a commit without evidence.
7. **Standards-tag validation:** Assign only the ISO/IEC/IEEE 26514:2022 information-quality characteristics supported by the evidence. Include clause numbers and a concise rationale.
8. **Usability-impact validation:** Separately assess the likely effect on a user's ability to find, understand, or use the information. Do not confuse this impact assessment with the formal information-quality tags.
9. **Correction validation:** Ensure the proposed correction reflects actual implementation and does not introduce unsupported behavior.

## ISO/IEC/IEEE 26514:2022 Information-Quality Tags

Use the following Clause 7 characteristics as the primary standards-based tags:

| Clause | Characteristic | Apply when the documentation... |
|---|---|---|
| 7.2 | Correctness | States behavior, facts, procedures, or values inaccurately. |
| 7.3 | Consistency | Conflicts with itself or uses terminology, presentation, or conventions inconsistently in a way that impairs information quality. |
| 7.4 | Comprehensibility | Is difficult for its intended audience to understand or interpret. |
| 7.5 | Conciseness | Includes unnecessary wording or repetition that makes the information less efficient to use. |
| 7.6 | Minimalism | Includes content that is not needed for the user's task and distracts from the relevant information. |
| 7.7 | Accessibility | Presents information in a way that prevents or impairs access by users, including relevant accessibility barriers. |

## Multiple Attribute Classification

- A finding may be associated with one or more ISO/IEC/IEEE 26514:2022 information-quality characteristics.
- Evaluate each characteristic independently.
- Assign an attribute only when there is sufficient evidence that the finding violates or negatively affects that characteristic.
- Provide a separate justification for every assigned attribute.
- Do not assign attributes merely because they are related to the general nature of the finding.
- A single piece of evidence may support multiple attributes, provided each interpretation is independently justified.
- Do not force a single primary attribute when multiple characteristics are genuinely affected.

### Usability and Clarity

- **Usability:** Assess separately as the likely impact on users' ability to find, understand, and use the documentation to accomplish their tasks. Do not list it as one of the six Clause 7 information-quality characteristics.
- **Clarity:** Use as a diagnostic tag, usually mapped to **Comprehensibility (7.4)**. Do not present Clarity as a separate Clause 7 characteristic.
- Other diagnostic tags may include terminology, navigation, completeness, examples, discoverability, and task flow. These are useful descriptors, not automatically formal Clause 7 characteristics.
- One finding may have multiple information-quality tags, but each must have its own evidence-based rationale.
- Do not force a standards tag when none of the listed characteristics is demonstrably implicated. Explain the limitation instead.

## Causality Labels

Use one:

- **Change-induced:** Evidence shows the investigated change caused the documentation to become inaccurate, incomplete, or otherwise deficient.
- **Pre-existing:** Evidence shows the issue existed before the investigated change.
- **Unattributed:** The issue is verified, but its origin cannot be established from available history.
- **Unverified:** The issue itself or its relationship to implementation is not yet sufficiently supported.

## Finding Quality Gate

A finding is ready to report only when:

- The code and documentation references are real and precise.
- Implemented behavior is supported by inspected evidence.
- The discrepancy is explicit.
- Causality is not overstated.
- The ISO tags and clause rationales are justified.
- Usability impact is separately explained.
- The suggested correction is consistent with the implementation.

If any condition is unmet, investigate further or report the limitation clearly.
