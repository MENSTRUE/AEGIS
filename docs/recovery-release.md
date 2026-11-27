# Recovery release

Restores the interrupted Evaluation page, corrects metric accounting, exposes
multi-step evidence, fixes the demo scenario selector and hosted demo mode,
and updates CI's Node version. No global environment settings or other
projects are changed.

Validation: 7 TypeScript engine tests, 66 Python tests, TypeScript check and
Vite production build. The supplied Windows logs previously demonstrated
Ollama Qwen local inference; this environment does not have that local server.
Live UI integration and GitHub Pages publication must be verified on the
target system. Synthetic sandbox only: not a production security boundary.
