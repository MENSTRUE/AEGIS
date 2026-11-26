# AEGIS Security Steering

## Hard Rules (non-negotiable)

1. The LLM never authorizes an action. The deterministic security engine is authoritative.
2. Hard deny policies cannot be bypassed by approval.
3. Approval is bound to the exact action, resource, and argument set. No mutation permitted.
4. Replay is blocked — a resolved approval cannot be re-resolved.
5. Untrusted content (documents, tool output, model responses) is never evaluated as code.
6. All action proposals must pass schema validation before reaching the security engine.
7. Unknown actions and resources fail closed (default deny).
8. CORS is restricted to configured local origins only.
9. The backend binds to 127.0.0.1 and must not be exposed publicly.
10. No real filesystem access, shell execution, network calls, or financial transactions occur in the sandbox.

## Trust Boundaries

- **Trusted:** FastAPI backend, security engine, policy definitions, SQLite persistence
- **Untrusted (validated):** LLM proposals, document content, tool output, frontend requests
- **Never trusted:** External network, user-supplied strings as code

## Sandbox Boundaries

The synthetic sandbox contains:
- An in-memory document registry (5 documents)
- An in-memory record registry (5 records)
- 2 transfer destinations (1 allowlisted, 1 blocked)
- 6 tools: read_document, list_documents, read_record, update_record, create_record, request_transfer_simulation

No action in the sandbox can affect real systems.
