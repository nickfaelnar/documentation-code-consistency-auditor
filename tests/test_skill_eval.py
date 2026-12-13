"""
tests/test_skill_eval.py
Automated validation of Claude skill output schema, traceability integrity,
and pre-flight verification rules per CS260 specifications.
"""

import json
from pathlib import Path
import pytest
from jsonschema import validate, ValidationError

# Resolve schema path
SCHEMA_PATH = Path(__file__).parent.parent / "schema" / "output_schema.json"


@pytest.fixture(scope="session")
def output_schema():
    """Loads the official JSON Schema for audit reports."""
    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


# --- Synthetic Test Payloads ---

VALID_AUDIT_REPORT = {
    "audit_metadata": {
        "commit_id": "a4f8c2b",
        "analyzed_at": "2026-11-12T12:00:00Z",
        "code_repo": "src/core-engine",
        "docs_repo": "docs/public-guide",
        "summary": {
            "total_candidates_inspected": 3,
            "verified_inconsistencies": 1,
            "rejected_or_insufficient_evidence": 2
        }
    },
    "findings": [
        {
            "finding_id": "AUDIT-001",
            "finding_type": "Change-Induced Inconsistency",
            "commit_id": "a4f8c2b",
            "changed_file": "src/client/session_manager.py",
            "code_reference": "SessionManager.connect():L42-L58",
            "implemented_behavior": "connect() requires an integer 'max_retries' parameter and raises ConnectionTimeoutError upon failure.",
            "documentation_reference": {
                "file": "docs/guides/getting-started.md",
                "section": "Configuring Connection Sessions",
                "line_range": "L84-L92"
            },
            "inconsistency": "Documentation states connect() takes boolean flag 'retry_on_failure' and returns None on failure.",
            "suggested_correction": "Update parameter to 'max_retries: int = 3' and document ConnectionTimeoutError handling.",
            "supporting_evidence": {
                "code_excerpt": "def connect(self, endpoint: str, max_retries: int = 3) -> Connection:\n    # src/client/session_manager.py:44",
                "documentation_excerpt": "session.connect('[suspicious link removed]', retry_on_failure=True)\n    # docs/guides/getting-started.md:88"
            }
        }
    ],
    "rejected_findings_log": [
        {
            "candidate_target": "src/internal/helpers.py::_format_cache_key",
            "rejection_reason": "internal_refactoring_no_public_impact",
            "explanation": "Private helper rename; does not impact any public API contract or user documentation."
        },
        {
            "candidate_target": "docs/guides/auth.md#token-refresh",
            "rejection_reason": "unproven_behavior_comments_only",
            "explanation": "Commit message mentioned token changes, but executable logic in src/auth.py remained unchanged."
        }
    ]
}


# --- Test Cases ---

def test_valid_audit_report_conformance(output_schema):
    """Verifies that a fully populated, evidence-backed audit report passes schema validation."""
    validate(instance=VALID_AUDIT_REPORT, schema=output_schema)
    
    # Assert specific traceability invariants
    finding = VALID_AUDIT_REPORT["findings"][0]
    assert finding["finding_id"].startswith("AUDIT-")
    assert finding["finding_type"] in ["Change-Induced Inconsistency", "Pre-Existing Inconsistency"]
    assert "code_excerpt" in finding["supporting_evidence"]
    assert "documentation_excerpt" in finding["supporting_evidence"]


def test_missing_supporting_evidence_fails_schema(output_schema):
    """
    Enforces Ground-Truth Requirement:
    Findings lacking concrete code or documentation evidence excerpts must fail validation.
    """
    invalid_report = json.loads(json.dumps(VALID_AUDIT_REPORT))
    # Remove documentation excerpt to simulate hallucination or missing evidence
    del invalid_report["findings"][0]["supporting_evidence"]["documentation_excerpt"]

    with pytest.raises(ValidationError) as exc_info:
        validate(instance=invalid_report, schema=output_schema)
    assert "'documentation_excerpt' is a required property" in str(exc_info.value)


def test_invalid_finding_type_classification(output_schema):
    """Enforces that findings must be strictly classified as Change-Induced or Pre-Existing."""
    invalid_report = json.loads(json.dumps(VALID_AUDIT_REPORT))
    invalid_report["findings"][0]["finding_type"] = "Unknown Bug"

    with pytest.raises(ValidationError) as exc_info:
        validate(instance=invalid_report, schema=output_schema)
    assert "'Unknown Bug' is not one of" in str(exc_info.value)


def test_rejected_findings_log_structure(output_schema):
    """
    Enforces Transparency Requirement:
    Discarded candidates must have a valid standardized rejection reason and explanation.
    """
    invalid_report = json.loads(json.dumps(VALID_AUDIT_REPORT))
    invalid_report["rejected_findings_log"][0]["rejection_reason"] = "just_guessing"

    with pytest.raises(ValidationError) as exc_info:
        validate(instance=invalid_report, schema=output_schema)
    assert "'just_guessing' is not one of" in str(exc_info.value)


def test_empty_findings_with_logged_rejections(output_schema):
    """Validates negative test cases (e.g., pure internal refactors produce 0 findings but log discards)."""
    clean_run_report = {
        "audit_metadata": {
            "commit_id": "c9102ef",
            "analyzed_at": "2026-11-12T12:05:00Z",
            "code_repo": "src/core-engine",
            "docs_repo": "docs/public-guide",
            "summary": {
                "total_candidates_inspected": 1,
                "verified_inconsistencies": 0,
                "rejected_or_insufficient_evidence": 1
            }
        },
        "findings": [],
        "rejected_findings_log": [
            {
                "candidate_target": "src/db/pool.py::_optimize_query",
                "rejection_reason": "internal_refactoring_no_public_impact",
                "explanation": "Internal SQL query performance tuning without configuration or behavioral impact."
            }
        ]
    }
    
    validate(instance=clean_run_report, schema=output_schema)
    assert len(clean_run_report["findings"]) == 0
    assert len(clean_run_report["rejected_findings_log"]) == 1