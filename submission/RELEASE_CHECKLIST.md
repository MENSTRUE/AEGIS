# Final release checklist

- [ ] Installer ran cleanly; backups exist in `.aegis-backup`
- [ ] `npm test` (11) · `npm run check` · `pytest` (86)
- [ ] `VITE_DEMO_MODE=true npm run build` and local `npm run build`
- [ ] `python scripts/check_ablation_reproduces.py`
- [ ] `git diff --exit-code -- reports` shows no change after tests
- [ ] Live E2E (`python scripts/e2e_verify.py`) with backend + Ollama running — **not run in the build environment**
- [ ] `git diff --check` clean; no `.env`, `*.db`, model weights, `node_modules` staged
- [ ] Pushed to `origin main`; local and remote hashes match
- [ ] Settings → Pages → Source = GitHub Actions; deploy workflow green
- [ ] Open `https://menstrue.github.io/AEGIS/#/app/guide` on desktop and phone
- [ ] Correct `reports/dataset_provenance.md` date and Node version
- [ ] Submit with official criteria mapped in `submission/JUDGING_ALIGNMENT.md`
- [ ] Video recorded from `submission/VIDEO_SCRIPT_3MIN.md`
