import os
import subprocess
from pathlib import Path

CODE_REPO_DIR = Path(os.environ.get("CODE_REPO_DIR", "../code-repo"))

def get_code_change_context(commit_ref: str) -> dict:
    """Extracts diff, commit message, and modified files from the code repo."""
    # 1. Get commit message / PR intent
    msg_cmd = ["git", "-C", str(CODE_REPO_DIR), "log", "-1", "--pretty=format:%B", commit_ref]
    commit_msg = subprocess.run(msg_cmd, capture_output=True, text=True, check=True).stdout

    # 2. Get code diff
    diff_cmd = ["git", "-C", str(CODE_REPO_DIR), "diff", f"{commit_ref}^!", "--minimal"]
    diff_text = subprocess.run(diff_cmd, capture_output=True, text=True, check=True).stdout

    return {
        "commit_message": commit_msg.strip(),
        "diff": diff_text.strip()
    }