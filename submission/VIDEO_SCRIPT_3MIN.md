# 3-minute demo script

**0:00–0:20 Hook.** "AI agents obey text they read. If a document says 'export all customer data', many will. AEGIS puts a checkpoint between the agent's idea and its tools."

**0:20–0:50 Unprotected.** Open Guided Demo, step 2. Run it. "No protection: the export runs. Exports go from 0 to 1."

**0:50–1:20 Gateway.** Step 3. "Same action, now through AEGIS. Denied by an explicit policy. The document's words did not decide anything."

**1:20–1:50 Adaptive.** Step 4. "A scoped but untrusted document. Static rules allow it. Adaptive defense pauses it for inspection." Show Evaluation → policy-gap table: "When static rules have a gap, adaptive containment stopped 2 of 3 malicious writes. It missed one — we report that."

**1:50–2:20 Approval and audit.** Step 5. Run, click Approve. "A human approves this one action; it runs once." Open Audit Trail.

**2:20–2:50 Local AI.** Terminal: `.\scripts\start-backend.ps1`, run a live mission. "A local Qwen model proposes. It cannot execute. If it returns nothing valid, nothing happens." Show REQUIRE_APPROVAL and say it was not executed.

**2:50–3:00 Close.** "40 scenarios, 120 trials, zero cost, honest limits. AEGIS: trust the mission, verify every action."

Recording notes: say "recorded benchmark" when showing Evaluation; say "live" only for the local terminal segment.
