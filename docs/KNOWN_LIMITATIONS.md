# Known limitations

1. Research prototype; not a production security boundary.
2. Scenarios are authored by the developers; results do not generalize to real attackers.
3. B2's advantage appears only in small multi-step experiments and depends on thresholds the authors chose.
4. A single probe does not trigger escalation (PG-03).
5. Human approval is a local operator click; there is no identity, role or audit signature.
6. The sandbox is synthetic; "executed" means executed against fake in-memory data.
7. Live model behaviour may differ from deterministic benchmark behaviour; only two live runs were checked.
8. Public site is static: no backend, no Ollama, no persistence beyond browser storage.
9. FastAPI and Ollama must stay on `127.0.0.1`; there is no authentication layer.
10. Browser demo engine (TypeScript) and backend engine (Python) are separate implementations with similar, not identical, rules.
11. `src/index.css` is large and contains repeated blocks (technical debt, no functional impact).
