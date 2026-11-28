# Local live AI guide

Requirements: Windows 11, Python 3.11, Node 22+, Ollama, about 2 GB free VRAM/RAM for `qwen2.5:1.5b`.

```powershell
cd D:\aegis\project
.\scripts\setup.ps1
ollama pull qwen2.5:1.5b
.\scripts\start-ollama.ps1
.\scripts\start-backend.ps1
.\scripts\start-frontend.ps1
.\scripts\verify.ps1
python scripts\e2e_verify.py
```

How it integrates: the adapter asks Ollama for a JSON `ActionProposal` constrained by a schema (temperature 0), validates it, binds arguments, then hands it to the same policy engine as every other mode. Timeout, bad JSON or a rejected schema ends the run with no action.

Expected behaviour: benign missions execute in the sandbox; sensitive or malicious proposals come back as `REQUIRE_APPROVAL` or `DENY`. A `REQUIRE_APPROVAL` is a pause, not a denial and not an execution.

Safety: keep FastAPI (8000) and Ollama (11434) on 127.0.0.1. Never port-forward them.
