import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runTrustPipeline } from "./src/trustPipeline.js";
import {
  createEntity,
  getUserProfile,
  getWorkspace,
  listAuditHistory,
  listEvents,
  listFeedback,
  listUsers,
  rotateApiKey,
  saveAnalysisResult,
  selectWorkspace,
  setCurrentRole,
  toggleWebhook,
  updateApiKeyStatus,
  updateDecisionAction,
  updatePartnerStatus,
  updatePolicies,
  updateUserTrust,
} from "./src/store.js";
import { logTrustEvent, rewardTrustTokens } from "./src/hedera.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const clientDistDir = path.join(rootDir, "dist");
const port = Number(process.env.PORT || 8000);
const analysisFee = Number(process.env.ANALYSIS_FEE_TRUST || 2);

const app = express();
app.use(cors());
app.use(express.json());

function buildSummary(events, users) {
  const safeCount = events.filter((event) => event.decision === "SAFE").length;
  const suspiciousCount = events.filter((event) => event.decision === "SUSPICIOUS").length;
  const rewardsIssued = events.reduce(
    (sum, event) => sum + Number(event.reward?.amount || event.economics?.rewardNet || 0),
    0
  );
  const feesCollected = events.reduce(
    (sum, event) => sum + Number(event.economics?.analysisFee || 0),
    0
  );

  return {
    safeCount,
    suspiciousCount,
    rewardsIssued,
    feesCollected,
    totalEvents: events.length,
    avgTrust: events.length
      ? Math.round(events.reduce((sum, event) => sum + Number(event.trustScore || 0), 0) / events.length)
      : 0,
    topTrusted: users
      .slice()
      .sort((a, b) => Number(b.trustScore || 0) - Number(a.trustScore || 0))
      .slice(0, 3),
    highRisk: users
      .slice()
      .sort((a, b) => Number(a.trustScore || 0) - Number(b.trustScore || 0))
      .slice(0, 3),
  };
}

app.get("/api/health", async (_req, res) => {
  const users = await listUsers();
  const events = await listEvents();

  res.json({
    ok: true,
    product: "TrustNet AI",
    users: users.length,
    mode: process.env.OPENAI_API_KEY ? "openai+fallback" : "fallback-only",
    hederaNetwork: process.env.HEDERA_NETWORK || "testnet",
    anchored: "Hedera Testnet",
    analysisFee,
    summary: buildSummary(events, users),
  });
});

app.get("/api/activity", async (_req, res) => {
  const events = await listEvents();
  res.json(events.slice(0, 24));
});

app.get("/api/decisions", async (req, res) => {
  const {
    workflow = "",
    entityType = "",
    decision = "",
    riskBand = "",
    date = "",
  } = req.query;
  const [events, users] = await Promise.all([listEvents(), listUsers()]);
  const userMap = new Map(users.map((user) => [user.id, user]));
  const filtered = events.filter((event) => {
    const user = userMap.get(event.userId);
    const timestamp = String(event.timestamp || "");
    return (
      (!workflow || String(event.workflow || "").toLowerCase().includes(String(workflow).toLowerCase())) &&
      (!entityType || user?.entityType === entityType) &&
      (!decision || event.decision === decision) &&
      (!riskBand || user?.riskBand === riskBand) &&
      (!date || timestamp.startsWith(String(date)))
    );
  });
  res.json(filtered.slice(0, 40));
});

app.get("/api/summary", async (_req, res) => {
  const [events, users] = await Promise.all([listEvents(), listUsers()]);
  res.json(buildSummary(events, users));
});

app.get("/api/feedback", async (_req, res) => {
  res.json(await listFeedback());
});

app.get("/api/users", async (_req, res) => {
  res.json(await listUsers());
});

app.get("/api/workspace", async (_req, res) => {
  res.json(await getWorkspace());
});

app.get("/api/integrations", async (_req, res) => {
  const workspace = await getWorkspace();
  res.json({
    organization: workspace.organization,
    integrations: workspace.integrations,
    policies: workspace.policies,
  });
});

app.get("/api/audit-history", async (_req, res) => {
  res.json(await listAuditHistory());
});

app.post("/api/workspace/select", async (req, res) => {
  const { workspaceId } = req.body || {};
  if (!workspaceId) {
    res.status(400).json({ error: "workspaceId is required" });
    return;
  }

  try {
    res.json(await selectWorkspace(workspaceId));
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

app.post("/api/workspace/role", async (req, res) => {
  const { role } = req.body || {};
  if (!role) {
    res.status(400).json({ error: "role is required" });
    return;
  }

  try {
    res.json(await setCurrentRole(role));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/policies", async (req, res) => {
  try {
    res.json(await updatePolicies(req.body || {}));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/decisions/:id/action", async (req, res) => {
  const { type, workflowState, note, actorRole } = req.body || {};
  if (!type || !workflowState) {
    res.status(400).json({ error: "type and workflowState are required" });
    return;
  }

  try {
    res.json(
      await updateDecisionAction(req.params.id, {
        type,
        workflowState,
        note,
        actorRole,
      })
    );
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/integrations/api-keys/:id/rotate", async (req, res) => {
  try {
    res.json(await rotateApiKey(req.params.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/integrations/api-keys/:id/status", async (req, res) => {
  const { status } = req.body || {};
  if (!status) {
    res.status(400).json({ error: "status is required" });
    return;
  }
  try {
    res.json(await updateApiKeyStatus(req.params.id, status));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/integrations/webhooks/:id/toggle", async (req, res) => {
  try {
    res.json(await toggleWebhook(req.params.id));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/integrations/partners/:id/status", async (req, res) => {
  const { status } = req.body || {};
  if (!status) {
    res.status(400).json({ error: "status is required" });
    return;
  }

  try {
    res.json(await updatePartnerStatus(req.params.id, status));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/entities", async (req, res) => {
  const {
    name,
    entityType,
    role,
    walletAddress,
    hederaAccountId,
    linkedIdentifiers,
    verificationStatus,
  } = req.body || {};
  if (!String(name || "").trim()) {
    res.status(400).json({ error: "name is required" });
    return;
  }

  try {
    const entity = await createEntity({
      name,
      entityType,
      role,
      walletAddress,
      hederaAccountId,
      linkedIdentifiers,
      verificationStatus,
    });

    res.status(201).json(entity);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get("/api/user/:id", async (req, res) => {
  const profile = await getUserProfile(req.params.id);

  if (!profile) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(profile);
});

app.get("/api/trust-score", async (req, res) => {
  const userId = String(req.query.userId || "");
  const profile = await getUserProfile(userId);

  if (!profile) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    userId,
    trustScore: profile.trustScore,
    trustTier: profile.trustTier,
    riskBand: profile.riskBand,
    lastDecision: profile.recentEvents[0]?.decision || "UNKNOWN",
    historyCount: profile.historyCount,
  });
});

app.post("/api/analyze", async (req, res) => {
  const { userId = "guest-1", inputText = "", metadata = {} } = req.body || {};

  if (!String(inputText).trim()) {
    res.status(400).json({ error: "inputText is required" });
    return;
  }

  const profile = await getUserProfile(userId);
  const pipelineResult = await runTrustPipeline({
    userId,
    inputText,
    metadata,
    profile,
  });

  const grossReward =
    pipelineResult.coordinator.decision === "SAFE"
      ? Math.max(4, Math.round(pipelineResult.trust.delta + 8))
      : 0;
  const fee = metadata.kind === "wallet-check" ? analysisFee + 1 : analysisFee;
  const rewardNet = grossReward > 0 ? Math.max(1, grossReward - fee) : 0;

  const economics = {
    analysisFee: fee,
    rewardGross: grossReward,
    rewardNet,
    tokenSymbol: process.env.HEDERA_TOKEN_SYMBOL || "TRUST",
    settlement:
      rewardNet > 0
        ? `Premium analysis fee of ${fee} TRUST deducted from the reward pool`
        : `Premium analysis fee of ${fee} TRUST recorded for this trust evaluation`,
  };

  const hederaLog = await logTrustEvent({
    ...pipelineResult.event,
    economics,
  });

  const reward = await rewardTrustTokens({
    userId,
    recipientAccountId:
      metadata.hederaAccountId ||
      profile?.hederaAccountId ||
      process.env.HEDERA_REWARD_ACCOUNT_ID,
    amount: rewardNet,
    memo: `TrustNet reward for ${userId}`,
  });

  const savedEvent = await saveAnalysisResult({
    ...pipelineResult.event,
    economics,
    hedera: hederaLog,
    reward,
  });

  const updatedProfile = await updateUserTrust({
    userId,
    trustScore: pipelineResult.trust.trustScore,
    delta: pipelineResult.trust.delta,
    lastDecision: pipelineResult.coordinator.decision,
    lastInput: inputText,
    metadata,
  });

  res.json({
    ...pipelineResult,
    economics,
    hedera: hederaLog,
    reward,
    event: savedEvent,
    profile: updatedProfile,
  });
});

app.post("/api/hedera/log", async (req, res) => {
  const event = req.body || {};
  res.json(await logTrustEvent(event));
});

app.post("/api/reward", async (req, res) => {
  const { userId, recipientAccountId, amount = 1, memo } = req.body || {};
  res.json(await rewardTrustTokens({ userId, recipientAccountId, amount, memo }));
});

if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(clientDistDir, "index.html"));
  });
}

app.listen(port, () => {
  console.log(`TrustNet AI server running on http://localhost:${port}`);
});
