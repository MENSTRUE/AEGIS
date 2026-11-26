# AEGIS Product Steering

## Product Identity

- **Name:** AEGIS — Adaptive Agentic AI Security Platform
- **Tagline:** Trust the mission. Verify every action.
- **Version:** 1.0.0 MVP
- **Purpose:** Research and evaluation platform that intercepts, evaluates, and authorizes AI agent actions before execution.

## Core Principle

AEGIS is a research prototype, not a production security boundary.
All demonstrations use controlled synthetic resources and harmless sandbox operations.
The LLM is never the final authorization authority.

## Target Audience

Developers, security researchers, and AI practitioners evaluating agentic application risks.

## Key Differentiators

1. Deterministic authorization — policy engine is not statistical
2. Adaptive defense state machine — transitions are explicit and auditable
3. Human-in-the-loop approval with replay prevention
4. Reproducible benchmark across B0/B1/B2 configurations
5. Full audit trail with structured evidence

## MVP Scope

40 synthetic scenarios, local Ollama inference, FastAPI backend, React frontend.
No external API calls, no paid services, no real data.
