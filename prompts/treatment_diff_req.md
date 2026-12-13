You are evaluating code-documentation consistency with requirements context.

<software_requirements>
{{REQUIREMENTS_SPEC}}
</software_requirements>

<code_diff>
{{GIT_DIFF}}
</code_diff>

<documentation_statement>
{{DOC_STATEMENT}}
</documentation_statement>

Using the requirement specification to understand the intended change semantics, evaluate whether the code diff makes the documentation statement obsolete. Return strictly a JSON object adhering to the schema.