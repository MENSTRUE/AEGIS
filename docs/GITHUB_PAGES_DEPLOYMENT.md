# GitHub Pages deployment guide

The workflow `.github/workflows/deploy.yml` builds the public demo (`VITE_DEMO_MODE=true`) and publishes `dist/` with GitHub Pages. Vite uses `base: './'` and the app uses hash routing, so no server rewrite rules are needed.

1. Push to `main`.
2. Repository **Settings → Pages → Build and deployment → Source: GitHub Actions** (one-time).
3. Open **Actions → Deploy** and wait for the run to finish.
4. Open `https://menstrue.github.io/AEGIS/#/app/guide`.

Check after deployment: Guided Demo steps run; Evaluation shows *Recorded benchmark* badges; Documentation and Developer Guide open; an unknown hash such as `#/app/nope` shows "Page not found".

Status: configuration inspected and the demo build verified locally; the actual deployment has **not** been verified (it requires your GitHub account).

Never expose `127.0.0.1:8000` or `:11434` publicly; the Pages site does not need them.
