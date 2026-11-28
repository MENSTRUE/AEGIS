"""Pytest bootstrap: isolate every side effect of the test-suite.

The API tests POST to /benchmark/run and /benchmark/multistep/run, which persist
their results. Without isolation these runs overwrite the tracked evidence files
in ``reports/`` and create ``backend/aegis.db``. Redirect both to a temporary
directory *before* the application modules are imported.
"""
import os
import tempfile

_TMP = tempfile.mkdtemp(prefix="aegis-tests-")
os.environ.setdefault("AEGIS_REPORTS_DIR", os.path.join(_TMP, "reports"))
os.environ.setdefault("AEGIS_DB_PATH", os.path.join(_TMP, "aegis-test.db"))
