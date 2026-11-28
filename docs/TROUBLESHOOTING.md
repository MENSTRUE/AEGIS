# Troubleshooting

| Symptom | Fix |
|---|---|
| UI shows "Backend unreachable" | Start `scripts\start-backend.ps1`; check `http://127.0.0.1:8000/api/v1/health` |
| `ready` reports `ollama: false` | `scripts\start-ollama.ps1`; confirm `ollama list` shows `qwen2.5:1.5b` |
| Live run slow (seconds) | Expected on a 4 GB GPU; the model is small by design |
| Live run returns no action | Fail-closed behaviour: the model produced no valid proposal |
| `npm test` fails on syntax | Use a Node version that supports `--experimental-strip-types` (Node 22.6+) |
| Port 5173/8000/11434 busy | Stop the other process or change the port in the start scripts |
| Pages site blank | Confirm Settings → Pages → Source = GitHub Actions; hash URLs look like `/AEGIS/#/app` |
| Tests changed files in `reports/` | Should not happen; check `AEGIS_REPORTS_DIR` is not unset by your shell |
| Installer refuses a file | The file differs from the expected baseline; review your change, then rerun with `--force` only if intended |
