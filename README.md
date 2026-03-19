# TrustNet AI

TrustNet AI is a trust coordination platform for digital platforms. It is built for marketplaces, wallets, fintech apps, DAOs, gig platforms, and aid distribution systems that need workflow-level trust decisions, auditability, and tokenized incentives.

## Product Identity

TrustNet AI is not a consumer reputation widget.

It is:
- a B2B trust operations console
- an API platform for trust decisions
- an embedded trust layer for partner products

## What It Does

Organizations use TrustNet AI to:
- onboard entities into a workspace
- send trust events for payout review, onboarding, wallet risk, and grant risk
- receive coordinated AI trust decisions
- route those decisions through operator workflows
- anchor results on Hedera
- manage a portable trust and token incentive layer

## Core Surfaces

- `Overview`
  - trust events processed
  - suspicious events caught
  - rewards issued
  - workflow system health

- `Entities`
  - workspace-scoped trust identities
  - wallet/account details
  - verification state
  - evidence and token balance
  - portable trust passport view

- `Decisions`
  - workflow monitoring
  - decision actions
  - filters
  - agent-by-agent explainability

- `Hedera Proof`
  - audit timeline
  - transaction explorer links
  - compliance case detail
  - downloadable proof bundles

- `Integrations`
  - API endpoints
  - API key lifecycle
  - webhook health and delivery logs
  - partner connectivity
  - editable trust policy thresholds

## Architecture

```text
Frontend: React + Vite enterprise console
Backend: Node.js + Express API
AI Layer: Fraud Agent -> Validation Agent -> Trust Agent -> Coordinator Agent
Hedera Layer: HCS audit logging + HTS TRUST token economics
Data Layer: MongoDB when configured, JSON fallback otherwise
```

## Hedera Business Purpose

TrustNet AI uses Hedera for:
- immutable audit trails
- shared trust proof between organizations
- portable event history
- TRUST token rewards and fee flows

## Multi-Tenant Model

- multiple workspaces
- active workspace switching
- workspace-scoped entities and decisions
- role concepts: `admin`, `analyst`, `compliance`, `viewer`
- role-aware permissions for onboarding, routing, policy changes, and integration actions

## Key APIs

- `POST /api/analyze`
- `POST /api/entities`
- `GET /api/decisions`
- `POST /api/decisions/:id/action`
- `GET /api/audit-history`
- `GET /api/workspace`
- `POST /api/workspace/select`
- `POST /api/workspace/role`
- `POST /api/policies`
- `POST /api/integrations/api-keys/:id/rotate`
- `POST /api/integrations/api-keys/:id/status`
- `POST /api/integrations/webhooks/:id/toggle`
- `POST /api/integrations/partners/:id/status`
- `GET /api/trust-score?userId=...`
- `GET /api/summary`
- `GET /api/health`

## Environment

Copy `.env.example` to `.env` and set:

- `MONGODB_URI`
- `HEDERA_ACCOUNT_ID`
- `HEDERA_PRIVATE_KEY`
- `HEDERA_REWARD_ACCOUNT_ID`
- optional `OPENAI_API_KEY`
- optional `HEDERA_TOPIC_ID`
- optional `HEDERA_TOKEN_ID`
- `ANALYSIS_FEE_TRUST`

## Run

Install:

```bash
cmd /c npm install
```

Backend:

```bash
cmd /c npm run dev:server
```

Frontend:

```bash
cmd /c npm run dev:client
```

Production build:

```bash
cmd /c npm run build
```

## Demo Script

1. Open the enterprise console.
2. Switch between workspaces and operator roles.
3. Show entity onboarding inside a workspace.
4. Run a workflow decision.
5. Route a decision with `Approve`, `Hold`, or `Escalate`.
6. Open the explainability cards for fraud, validation, trust, and coordinator logic.
7. Show the Hedera proof timeline and download a proof bundle.
8. Show API keys, webhook logs, and partner trust portability in Integrations.

## Validation Notes

- deterministic fallback agents keep the demo stable without OpenAI spend
- MongoDB is optional because JSON fallback is built in
- Hedera can run real or simulated depending on credentials

## Remaining Manual QA

After starting both servers, verify:
- workspace switching
- role switching
- entity onboarding permissions
- decision filters
- decision actions
- policy updates
- API key revoke / regenerate
- webhook pause / resume
- partner status changes
- proof bundle download
