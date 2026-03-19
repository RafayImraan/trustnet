import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, "..", "data", "runtime");
const files = {
  users: path.join(dataDir, "users.json"),
  events: path.join(dataDir, "events.json"),
  feedback: path.join(dataDir, "feedback.json"),
  workspace: path.join(dataDir, "workspace.json"),
};

const seedWorkspace = {
  activeWorkspaceId: "org-trustnet-demo",
  currentUser: {
    id: "user-admin-1",
    name: "Amina Khan",
    role: "admin",
    title: "Head of Trust Operations",
  },
  workspaces: [
    {
      id: "org-trustnet-demo",
      name: "TrustNet Capital",
      vertical: "Digital economy trust operations",
      workspaceTier: "enterprise",
      region: "Global",
      roles: ["admin", "analyst", "compliance", "viewer"],
      members: [
        { id: "user-admin-1", name: "Amina Khan", role: "admin", title: "Head of Trust Operations" },
        { id: "user-analyst-1", name: "Kareem Noor", role: "analyst", title: "Risk Analyst" },
        { id: "user-compliance-1", name: "Sara Zia", role: "compliance", title: "Compliance Lead" },
      ],
      integrations: {
        apiKeys: [
          {
            id: "key_live_trust_console",
            label: "Primary trust API key",
            status: "active",
            lastRotatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
            prefix: "tn_live_8fj3",
            usageLast24h: 1824,
          },
          {
            id: "key_partner_gig",
            label: "Gig marketplace connector",
            status: "active",
            lastRotatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString(),
            prefix: "tn_live_g9la",
            usageLast24h: 914,
          },
        ],
        webhooks: [
          {
            id: "wh_payout_flagged",
            target: "https://partner.example/payouts/review",
            status: "live",
            event: "decision.flagged",
            lastDeliveryAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
            deliveryAttempts: 341,
            failedDeliveries: 3,
          },
          {
            id: "wh_wallet_alert",
            target: "https://partner.example/wallets/risk",
            status: "live",
            event: "wallet.risk_detected",
            lastDeliveryAt: new Date(Date.now() - 1000 * 60 * 7).toISOString(),
            deliveryAttempts: 198,
            failedDeliveries: 1,
          },
        ],
        webhookLogs: [
          {
            id: "log-1",
            webhookId: "wh_payout_flagged",
            status: "delivered",
            attempt: 1,
            timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
          },
          {
            id: "log-2",
            webhookId: "wh_wallet_alert",
            status: "failed",
            attempt: 2,
            timestamp: new Date(Date.now() - 1000 * 60 * 19).toISOString(),
          },
        ],
        partners: [
          {
            id: "partner-marketplace",
            name: "Escrow Marketplace",
            status: "connected",
            trustPassport: "enabled",
            sharedRecords: 284,
          },
          {
            id: "partner-ngo",
            name: "AidFlow Network",
            status: "connected",
            trustPassport: "enabled",
            sharedRecords: 121,
          },
          {
            id: "partner-wallet",
            name: "Trust Wallet Gateway",
            status: "pilot",
            trustPassport: "pilot",
            sharedRecords: 67,
          },
        ],
        usageStats: {
          requestsLast24h: 4218,
          flaggedLast24h: 72,
          avgLatencyMs: 314,
        },
      },
      policies: {
        payoutReviewThreshold: 52,
        walletBlockThreshold: 68,
        rewardMode: "net-reward-after-fee",
        portableTrustPolicy: "shared-consensus-proof",
        manualReviewWindowMinutes: 45,
        autoApproveVerifiedThreshold: 84,
      },
      compliance: {
        controls: [
          "Immutable Hedera audit log",
          "Portable trust proofs",
          "Tokenized incentive ledger",
          "Role-based review routing",
        ],
        alerts: [
          {
            id: "cmp-1",
            severity: "medium",
            title: "Two payout reviews awaiting compliance sign-off",
            createdAt: new Date(Date.now() - 1000 * 60 * 54).toISOString(),
          },
        ],
      },
    },
    {
      id: "org-market-ops",
      name: "Atlas Market Ops",
      vertical: "Marketplace payouts",
      workspaceTier: "growth",
      region: "EMEA",
      roles: ["admin", "analyst", "viewer"],
      members: [
        { id: "user-market-1", name: "Daniel Ross", role: "analyst", title: "Marketplace Risk Manager" },
      ],
      integrations: {
        apiKeys: [
          {
            id: "key_atlas_market",
            label: "Atlas payout API",
            status: "active",
            lastRotatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
            prefix: "tn_live_at9x",
            usageLast24h: 308,
          },
        ],
        webhooks: [
          {
            id: "wh_atlas_review",
            target: "https://atlas.example/review",
            status: "paused",
            event: "decision.review_required",
            lastDeliveryAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
            deliveryAttempts: 74,
            failedDeliveries: 6,
          },
        ],
        webhookLogs: [
          {
            id: "log-atlas-1",
            webhookId: "wh_atlas_review",
            status: "paused",
            attempt: 1,
            timestamp: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
          },
        ],
        partners: [
          {
            id: "partner-atlas",
            name: "Atlas Escrow",
            status: "connected",
            trustPassport: "pilot",
            sharedRecords: 43,
          },
        ],
        usageStats: {
          requestsLast24h: 516,
          flaggedLast24h: 14,
          avgLatencyMs: 289,
        },
      },
      policies: {
        payoutReviewThreshold: 58,
        walletBlockThreshold: 70,
        rewardMode: "net-reward-after-fee",
        portableTrustPolicy: "workspace-only",
        manualReviewWindowMinutes: 30,
        autoApproveVerifiedThreshold: 88,
      },
      compliance: {
        controls: ["Immutable Hedera audit log", "Workspace-scoped trust proof"],
        alerts: [],
      },
    },
  ],
};

const seedUsers = [
  {
    id: "merchant-204",
    workspaceId: "org-trustnet-demo",
    name: "Nadia Commerce",
    entityType: "merchant",
    role: "Marketplace seller",
    trustScore: 82,
    trustTier: "verified",
    riskBand: "normal",
    historyCount: 14,
    verificationStatus: "verified",
    tokenBalance: 148,
    linkedEvidence: ["KYB verified", "Escrow release history", "Low dispute rate"],
    linkedIdentifiers: ["merchant@trustnet.ai", "escrow-marketplace", "0.0.8267496"],
    walletAddress: "0.0.8267496",
    hederaAccountId: "0.0.8267496",
    recentEvents: [],
  },
  {
    id: "wallet-991",
    workspaceId: "org-trustnet-demo",
    name: "Kareem Wallet",
    entityType: "wallet",
    role: "Retail trader",
    trustScore: 58,
    trustTier: "emerging",
    riskBand: "elevated",
    historyCount: 6,
    verificationStatus: "monitored",
    tokenBalance: 26,
    linkedEvidence: ["New wallet cohort", "Unverified counterparties"],
    linkedIdentifiers: ["wallet-risk-monitor", "0.0.991204"],
    walletAddress: "0.0.991204",
    hederaAccountId: "",
    recentEvents: [],
  },
  {
    id: "ngo-77",
    workspaceId: "org-trustnet-demo",
    name: "OpenRelief Node",
    entityType: "recipient",
    role: "Aid disbursement program",
    trustScore: 91,
    trustTier: "verified",
    riskBand: "normal",
    historyCount: 19,
    verificationStatus: "verified",
    tokenBalance: 204,
    linkedEvidence: ["Approved grant registry", "Verified field partners", "Audit-ready proofs"],
    linkedIdentifiers: ["aidflow-network", "0.0.456789"],
    walletAddress: "0.0.456789",
    hederaAccountId: "0.0.456789",
    recentEvents: [],
  },
  {
    id: "seller-atlas-12",
    workspaceId: "org-market-ops",
    name: "Atlas Seller Twelve",
    entityType: "seller",
    role: "Marketplace seller",
    trustScore: 67,
    trustTier: "trusted",
    riskBand: "guarded",
    historyCount: 8,
    verificationStatus: "monitored",
    tokenBalance: 39,
    linkedEvidence: ["Payout history", "Dispute review completed"],
    linkedIdentifiers: ["atlas-seller-12", "0.0.512512"],
    walletAddress: "0.0.512512",
    hederaAccountId: "0.0.512512",
    partnerTrustRecords: [
      { partnerId: "partner-atlas", partnerName: "Atlas Escrow", score: 69, status: "synced" },
    ],
    recentEvents: [],
  },
];

const seedEvents = [
  {
    id: "evt-seed-1",
    workspaceId: "org-trustnet-demo",
    userId: "merchant-204",
    inputText: "Buyer requested invoice verification before releasing escrow funds.",
    fraudScore: 18,
    validationScore: 88,
    trustScore: 82,
    decision: "SAFE",
    confidence: 79,
    timestamp: new Date(Date.now() - 1000 * 60 * 32).toISOString(),
    trustTier: "verified",
    economics: { analysisFee: 2, rewardGross: 11, rewardNet: 9, tokenSymbol: "TRUST" },
    hedera: { transactionId: "sim-hcs-seed-1", mode: "simulated" },
    reward: { amount: 9, status: "simulated", tokenId: "demo-trust-token" },
    workflow: "Approve Or Block Payout",
    workflowState: "approved",
    actionHistory: [
      {
        type: "approve",
        actorRole: "analyst",
        actorName: "Kareem Noor",
        note: "Escrow release matched verified merchant history.",
        timestamp: new Date(Date.now() - 1000 * 60 * 28).toISOString(),
      },
    ],
    fraudReasons: ["No critical fraud pattern found"],
    validationFlags: ["Behavior aligns with stable historical activity"],
    trustNarrative: "Trust strengthened after coordinated analysis",
  },
  {
    id: "evt-seed-2",
    workspaceId: "org-trustnet-demo",
    userId: "wallet-991",
    inputText: "URGENT: connect wallet to claim guaranteed airdrop reward today.",
    fraudScore: 79,
    validationScore: 31,
    trustScore: 39,
    decision: "SUSPICIOUS",
    confidence: 88,
    timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    trustTier: "high-risk",
    economics: { analysisFee: 2, rewardGross: 0, rewardNet: 0, tokenSymbol: "TRUST" },
    hedera: { transactionId: "sim-hcs-seed-2", mode: "simulated" },
    reward: { amount: 0, status: "blocked" },
    workflow: "Flag Suspicious Wallet Interaction",
    workflowState: "escalated",
    actionHistory: [
      {
        type: "escalate",
        actorRole: "compliance",
        actorName: "Sara Zia",
        note: "Airdrop pattern matched fraud cohort. Held for manual review.",
        timestamp: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
      },
    ],
    fraudReasons: ["High-risk phishing language detected", "Wallet-targeted interaction pattern"],
    validationFlags: ["Language pattern conflicts with authentic operational behavior"],
    trustNarrative: "Trust reduced due to fraud and validation signals",
  },
  {
    id: "evt-seed-3",
    workspaceId: "org-trustnet-demo",
    userId: "ngo-77",
    inputText: "Partner wallet 0.0.456789 matched approved aid-disbursement registry.",
    fraudScore: 14,
    validationScore: 91,
    trustScore: 92,
    decision: "SAFE",
    confidence: 90,
    timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    trustTier: "verified",
    economics: { analysisFee: 3, rewardGross: 14, rewardNet: 11, tokenSymbol: "TRUST" },
    hedera: { transactionId: "sim-hcs-seed-3", mode: "simulated" },
    reward: { amount: 11, status: "simulated", tokenId: "demo-trust-token" },
    workflow: "Assess Grant Recipient Risk",
    workflowState: "approved",
    actionHistory: [
      {
        type: "approve",
        actorRole: "admin",
        actorName: "Amina Khan",
        note: "Recipient matched approved registry and prior proof chain.",
        timestamp: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
      },
    ],
    fraudReasons: ["Contains credible business-context language"],
    validationFlags: ["Operational language matches legitimate workflow"],
    trustNarrative: "Trust strengthened after coordinated analysis",
  },
  {
    id: "evt-seed-4",
    workspaceId: "org-market-ops",
    userId: "seller-atlas-12",
    inputText: "Seller payout review requested after buyer confirmation and completed shipment proof.",
    fraudScore: 26,
    validationScore: 72,
    trustScore: 68,
    decision: "SAFE",
    confidence: 74,
    timestamp: new Date(Date.now() - 1000 * 60 * 9).toISOString(),
    trustTier: "trusted",
    economics: { analysisFee: 2, rewardGross: 7, rewardNet: 5, tokenSymbol: "TRUST" },
    hedera: { transactionId: "sim-hcs-seed-4", mode: "simulated" },
    reward: { amount: 5, status: "simulated", tokenId: "demo-trust-token" },
    workflow: "Approve Or Block Payout",
    workflowState: "review-required",
    actionHistory: [
      {
        type: "hold",
        actorRole: "analyst",
        actorName: "Daniel Ross",
        note: "Awaiting second partner proof before release.",
        timestamp: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
      },
    ],
    fraudReasons: ["No critical fraud pattern found"],
    validationFlags: ["Payload structure appears authentic"],
    trustNarrative: "Trust strengthened after coordinated analysis",
  },
];

const seedFeedback = [
  { id: 1, author: "Marketplace Ops", quote: "TrustNet AI helped us stop a fake payout request before settlement." },
  { id: 2, author: "Wallet Support Lead", quote: "The wallet risk checker gives our agents an instant confidence baseline." },
  { id: 3, author: "DAO Treasury Manager", quote: "Hedera logging makes every trust action auditable for compliance reviews." },
  { id: 4, author: "Gig Platform PM", quote: "Trust-as-a-Service let us plug scoring into onboarding in less than a day." },
  { id: 5, author: "NGO Coordinator", quote: "We can explain why a transfer was flagged instead of relying on black-box alerts." },
  { id: 6, author: "Risk Analyst", quote: "The coordinated agents catch patterns a single classifier would miss." },
  { id: 7, author: "Web3 Growth Team", quote: "Tokenized rewards turned good behavior into a measurable incentive loop." },
];

let mongoState;

async function ensureDataFiles() {
  await fs.mkdir(dataDir, { recursive: true });
  const seedMap = {
    users: seedUsers,
    events: seedEvents,
    feedback: seedFeedback,
    workspace: seedWorkspace,
  };

  await Promise.all(
    Object.entries(files).map(async ([key, file]) => {
      try {
        await fs.access(file);
      } catch {
        await fs.writeFile(file, JSON.stringify(seedMap[key], null, 2));
      }
    })
  );
}

async function readJson(file) {
  await ensureDataFiles();
  return JSON.parse(await fs.readFile(file, "utf8"));
}

async function writeJson(file, value) {
  await ensureDataFiles();
  await fs.writeFile(file, JSON.stringify(value, null, 2));
}

async function ensureMongo() {
  if (mongoState !== undefined) return mongoState;
  if (!process.env.MONGODB_URI) {
    mongoState = false;
    return mongoState;
  }

  try {
    const mongoose = await import("mongoose");
    await mongoose.default.connect(process.env.MONGODB_URI, { dbName: "trustnet_ai" });

    const userSchema = new mongoose.default.Schema({}, { strict: false, collection: "users" });
    const eventSchema = new mongoose.default.Schema({}, { strict: false, collection: "events" });
    const feedbackSchema = new mongoose.default.Schema({}, { strict: false, collection: "feedback" });
    const workspaceSchema = new mongoose.default.Schema({}, { strict: false, collection: "workspace" });

    mongoState = {
      User: mongoose.default.models.User || mongoose.default.model("User", userSchema),
      Event: mongoose.default.models.Event || mongoose.default.model("Event", eventSchema),
      Feedback: mongoose.default.models.Feedback || mongoose.default.model("Feedback", feedbackSchema),
      Workspace: mongoose.default.models.Workspace || mongoose.default.model("Workspace", workspaceSchema),
    };

    if ((await mongoState.User.countDocuments()) === 0) await mongoState.User.insertMany(seedUsers);
    else {
      for (const user of seedUsers) {
        const exists = await mongoState.User.countDocuments({ id: user.id });
        if (!exists) await mongoState.User.create(user);
      }
    }
    if ((await mongoState.Event.countDocuments()) === 0) await mongoState.Event.insertMany(seedEvents);
    else {
      for (const event of seedEvents) {
        const exists = await mongoState.Event.countDocuments({ id: event.id });
        if (!exists) await mongoState.Event.create(event);
      }
    }
    if ((await mongoState.Feedback.countDocuments()) === 0) await mongoState.Feedback.insertMany(seedFeedback);
    if ((await mongoState.Workspace.countDocuments()) === 0) await mongoState.Workspace.create(seedWorkspace);

    return mongoState;
  } catch {
    mongoState = false;
    return mongoState;
  }
}

function deriveRiskBand(score) {
  if (score >= 80) return "normal";
  if (score >= 60) return "guarded";
  if (score >= 40) return "elevated";
  return "critical";
}

function deriveTrustTier(score) {
  if (score >= 80) return "verified";
  if (score >= 60) return "trusted";
  if (score >= 40) return "emerging";
  return "high-risk";
}

function normalizeEvent(event) {
  return {
    ...event,
    workspaceId: event.workspaceId || inferWorkspaceId(event.userId, event.metadata?.workspaceId),
    workflow: event.workflow || event.metadata?.workflow || "Trust decision",
    workflowState:
      event.workflowState || (event.decision === "SUSPICIOUS" ? "review-required" : "approved"),
    actionHistory: event.actionHistory || [],
  };
}

function normalizeUser(user) {
  return {
    ...user,
    workspaceId: user.workspaceId || inferWorkspaceId(user.id),
    partnerTrustRecords: user.partnerTrustRecords || [],
  };
}

function inferWorkspaceId(id, fallback) {
  if (fallback) return fallback;
  if (String(id || "").startsWith("seller-atlas")) return "org-market-ops";
  return "org-trustnet-demo";
}

function mergeById(items, seeds) {
  const map = new Map(items.map((item) => [item.id, item]));
  for (const seed of seeds) {
    if (!map.has(seed.id)) map.set(seed.id, seed);
  }
  return Array.from(map.values());
}

function normalizeWorkspaceModel(raw) {
  if (!raw) return seedWorkspace;
  if (Array.isArray(raw.workspaces) && raw.workspaces.length > 0) {
    return {
      activeWorkspaceId: raw.activeWorkspaceId || raw.workspaces[0].id,
      currentUser: raw.currentUser || seedWorkspace.currentUser,
      workspaces: raw.workspaces,
    };
  }

  const legacyWorkspace = {
    id: raw.organization?.id || "org-trustnet-demo",
    name: raw.organization?.name || "TrustNet Capital",
    vertical: raw.organization?.vertical || "Digital economy trust operations",
    workspaceTier: raw.organization?.workspaceTier || "enterprise",
    region: raw.organization?.region || "Global",
    roles: ["admin", "analyst", "compliance", "viewer"],
    members: seedWorkspace.workspaces[0].members,
    integrations: raw.integrations || seedWorkspace.workspaces[0].integrations,
    policies: raw.policies || seedWorkspace.workspaces[0].policies,
    compliance: seedWorkspace.workspaces[0].compliance,
  };

  return {
    activeWorkspaceId: legacyWorkspace.id,
    currentUser: seedWorkspace.currentUser,
    workspaces: [legacyWorkspace],
  };
}

function getActiveWorkspaceRecord(model) {
  return (
    model.workspaces.find((workspace) => workspace.id === model.activeWorkspaceId) ||
    model.workspaces[0]
  );
}

function getCurrentMember(model, workspace) {
  const members = workspace.members || [];
  return (
    members.find((member) => member.id === model.currentUser?.id) ||
    members.find((member) => member.role === model.currentUser?.role) ||
    members[0] ||
    seedWorkspace.currentUser
  );
}

function getRolePermissions(role) {
  const map = {
    admin: [
      "workspace.manage",
      "entity.create",
      "decision.route",
      "policy.manage",
      "integration.manage",
      "integration.keys.manage",
      "integration.webhooks.manage",
      "compliance.review",
    ],
    analyst: ["entity.create", "decision.route", "integration.view"],
    compliance: ["decision.route", "policy.manage", "compliance.review", "integration.view"],
    viewer: ["integration.view"],
  };
  return map[role] || map.viewer;
}

function enforcePermission(workspace, role, permission) {
  const permissions = getRolePermissions(role);
  if (!permissions.includes(permission)) {
    throw new Error(`Permission denied for role ${role}`);
  }
  if (!workspace) {
    throw new Error("Workspace not found");
  }
}

async function readWorkspaceModel() {
  const mongo = await ensureMongo();
  if (mongo) {
    const workspace = await mongo.Workspace.findOne().lean();
    return normalizeWorkspaceModel(workspace || seedWorkspace);
  }

  return normalizeWorkspaceModel(await readJson(files.workspace));
}

async function writeWorkspaceModel(model) {
  const normalized = normalizeWorkspaceModel(model);
  const mongo = await ensureMongo();
  if (mongo) {
    await mongo.Workspace.updateOne({}, normalized, { upsert: true });
    return normalized;
  }

  await writeJson(files.workspace, normalized);
  return normalized;
}

function buildAuditHistory(events, workspaceModel) {
  const activeWorkspace = getActiveWorkspaceRecord(workspaceModel);
  const complianceAlerts = (activeWorkspace.compliance?.alerts || []).map((alert) => ({
    id: alert.id,
    kind: "compliance-alert",
    title: alert.title,
    status: alert.severity,
    timestamp: alert.createdAt,
    details: "Raised by workspace compliance controls",
  }));

  const eventAudit = events.slice(0, 30).map((event) => ({
    id: `audit-${event.id}`,
    kind: "hedera-proof",
    title: `${event.workflow || "Trust decision"} anchored on Hedera`,
    status: event.reward?.status || event.hedera?.mode || "recorded",
    timestamp: event.timestamp,
    details: `${event.decision} with ${event.confidence || 0}% confidence`,
    transactionId: event.hedera?.transactionId || "",
    topicId: event.hedera?.topicId || "",
    tokenId: event.reward?.tokenId || "",
    entityId: event.userId,
    workspaceId: event.workspaceId,
    reviewNotes: event.actionHistory || [],
    reviewer: event.actionHistory?.[0]?.actorName || event.actionHistory?.[0]?.actorRole || "",
    proofBundle: {
      eventId: event.id,
      workflow: event.workflow,
      decision: event.decision,
      confidence: event.confidence,
      transactionId: event.hedera?.transactionId || "",
      tokenId: event.reward?.tokenId || "",
      rewardStatus: event.reward?.status || "",
    },
  }));

  return [...eventAudit, ...complianceAlerts].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );
}

export async function listUsers() {
  const workspace = await getWorkspace();
  const mongo = await ensureMongo();
  if (mongo) {
    const users = await mongo.User.find({ workspaceId: workspace.activeWorkspaceId }).lean();
    return users.map(normalizeUser);
  }
  const users = mergeById(await readJson(files.users), seedUsers);
  return users
    .map(normalizeUser)
    .filter((user) => user.workspaceId === workspace.activeWorkspaceId);
}

export async function listEvents() {
  const workspace = await getWorkspace();
  const mongo = await ensureMongo();
  if (mongo) {
    const events = await mongo.Event.find({ workspaceId: workspace.activeWorkspaceId })
      .sort({ timestamp: -1 })
      .limit(60)
      .lean();
    return events.map(normalizeEvent);
  }
  const events = mergeById(await readJson(files.events), seedEvents);
  return events
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .map(normalizeEvent)
    .filter((event) => event.workspaceId === workspace.activeWorkspaceId);
}

export async function listFeedback() {
  const mongo = await ensureMongo();
  if (mongo) return mongo.Feedback.find().lean();
  return readJson(files.feedback);
}

export async function getWorkspace() {
  const model = await readWorkspaceModel();
  const activeWorkspace = getActiveWorkspaceRecord(model);
  const currentMember = getCurrentMember(model, activeWorkspace);
  return {
    activeWorkspaceId: model.activeWorkspaceId,
    currentUser: currentMember,
    workspaces: model.workspaces.map((workspace) => ({
      id: workspace.id,
      name: workspace.name,
      vertical: workspace.vertical,
      workspaceTier: workspace.workspaceTier,
      region: workspace.region,
    })),
    organization: {
      id: activeWorkspace.id,
      name: activeWorkspace.name,
      vertical: activeWorkspace.vertical,
      workspaceTier: activeWorkspace.workspaceTier,
      region: activeWorkspace.region,
    },
    roles: activeWorkspace.roles || [],
    members: activeWorkspace.members || [],
    permissions: getRolePermissions(currentMember.role),
    integrations: activeWorkspace.integrations || {},
    policies: activeWorkspace.policies || {},
    compliance: activeWorkspace.compliance || {},
  };
}

export async function getUserProfile(userId) {
  const [users, events] = await Promise.all([listUsers(), listEvents()]);
  const user = users.find((entry) => entry.id === userId);
  if (!user) return null;
  return {
    ...user,
    recentEvents: events.filter((event) => event.userId === userId).slice(0, 8),
  };
}

export async function saveAnalysisResult(event) {
  const workspace = await getWorkspace();
  const enriched = normalizeEvent({
    id: `evt-${Date.now()}`,
    workspaceId: event.workspaceId || event.metadata?.workspaceId || workspace.activeWorkspaceId,
    ...event,
  });
  const mongo = await ensureMongo();

  if (mongo) {
    await mongo.Event.create(enriched);
    return enriched;
  }

  const events = await readJson(files.events);
  events.unshift(enriched);
  await writeJson(files.events, events.slice(0, 120));
  return enriched;
}

export async function createEntity(payload) {
  const workspace = await getWorkspace();
  enforcePermission(workspace.organization, workspace.currentUser.role, "entity.create");
  const mongo = await ensureMongo();
  const entity = {
    id: payload.id || `entity-${Date.now()}`,
    workspaceId: workspace.activeWorkspaceId,
    name: payload.name,
    entityType: payload.entityType || "merchant",
    role: payload.role || "Platform entity",
    trustScore: 50,
    trustTier: "emerging",
    riskBand: "guarded",
    historyCount: 0,
    verificationStatus: payload.verificationStatus || "pending",
    tokenBalance: 0,
    linkedEvidence: payload.linkedEvidence || [],
    linkedIdentifiers: payload.linkedIdentifiers || [],
    walletAddress: payload.walletAddress || "",
    hederaAccountId: payload.hederaAccountId || "",
    recentEvents: [],
  };

  if (mongo) {
    await mongo.User.create(entity);
    return entity;
  }

  const users = await readJson(files.users);
  users.push(entity);
  await writeJson(files.users, users);
  return entity;
}

export async function listAuditHistory() {
  const [events, workspace] = await Promise.all([listEvents(), readWorkspaceModel()]);
  return buildAuditHistory(events, workspace);
}

export async function selectWorkspace(workspaceId) {
  const model = await readWorkspaceModel();
  const selectedWorkspace = model.workspaces.find((workspace) => workspace.id === workspaceId);
  if (!selectedWorkspace) throw new Error("Workspace not found");
  model.activeWorkspaceId = workspaceId;
  model.currentUser = selectedWorkspace.members?.[0] || model.currentUser;
  await writeWorkspaceModel(model);
  return getWorkspace();
}

export async function setCurrentRole(role) {
  const model = await readWorkspaceModel();
  const activeWorkspace = getActiveWorkspaceRecord(model);
  const nextMember =
    activeWorkspace.members?.find((member) => member.role === role) ||
    activeWorkspace.members?.[0];
  if (!nextMember) throw new Error("Role not available in active workspace");
  model.currentUser = {
    id: nextMember.id,
    name: nextMember.name,
    role: nextMember.role,
    title: nextMember.title,
  };
  await writeWorkspaceModel(model);
  return getWorkspace();
}

export async function updatePolicies(policies) {
  const workspace = await getWorkspace();
  enforcePermission(workspace.organization, workspace.currentUser.role, "policy.manage");
  const model = await readWorkspaceModel();
  const activeWorkspace = getActiveWorkspaceRecord(model);
  activeWorkspace.policies = {
    ...activeWorkspace.policies,
    ...policies,
  };
  await writeWorkspaceModel(model);
  return getWorkspace();
}

export async function updateDecisionAction(eventId, action) {
  const workspace = await getWorkspace();
  enforcePermission(workspace.organization, workspace.currentUser.role, "decision.route");
  const mongo = await ensureMongo();
  const events = await listEvents();
  const existing = events.find((event) => event.id === eventId);
  if (!existing) throw new Error("Decision not found");

  const actionEntry = {
    type: action.type,
    actorRole: action.actorRole || "analyst",
    actorName: workspace.currentUser.name,
    note: action.note || "",
    timestamp: new Date().toISOString(),
  };

  const updated = {
    ...existing,
    workflowState: action.workflowState || existing.workflowState,
    actionHistory: [actionEntry, ...(existing.actionHistory || [])].slice(0, 12),
  };

  if (mongo) {
    await mongo.Event.updateOne({ id: eventId }, updated);
    return updated;
  }

  const localEvents = await readJson(files.events);
  const eventIndex = localEvents.findIndex((event) => event.id === eventId);
  if (eventIndex >= 0) {
    localEvents[eventIndex] = updated;
    await writeJson(files.events, localEvents);
  }
  return updated;
}

export async function rotateApiKey(keyId) {
  const workspace = await getWorkspace();
  enforcePermission(workspace.organization, workspace.currentUser.role, "integration.keys.manage");
  const model = await readWorkspaceModel();
  const activeWorkspace = getActiveWorkspaceRecord(model);
  const keys = activeWorkspace.integrations?.apiKeys || [];
  const target = keys.find((key) => key.id === keyId);
  if (!target) throw new Error("API key not found");
  target.lastRotatedAt = new Date().toISOString();
  target.prefix = `tn_live_${Math.random().toString(36).slice(2, 6)}`;
  target.status = "rotated";
  target.usageLast24h = 0;
  await writeWorkspaceModel(model);
  return getWorkspace();
}

export async function updateApiKeyStatus(keyId, status) {
  const workspace = await getWorkspace();
  enforcePermission(workspace.organization, workspace.currentUser.role, "integration.keys.manage");
  const model = await readWorkspaceModel();
  const activeWorkspace = getActiveWorkspaceRecord(model);
  const keys = activeWorkspace.integrations?.apiKeys || [];
  const target = keys.find((key) => key.id === keyId);
  if (!target) throw new Error("API key not found");
  target.status = status;
  target.lastRotatedAt = new Date().toISOString();
  await writeWorkspaceModel(model);
  return getWorkspace();
}

export async function toggleWebhook(webhookId) {
  const workspace = await getWorkspace();
  enforcePermission(workspace.organization, workspace.currentUser.role, "integration.webhooks.manage");
  const model = await readWorkspaceModel();
  const activeWorkspace = getActiveWorkspaceRecord(model);
  const hooks = activeWorkspace.integrations?.webhooks || [];
  const target = hooks.find((hook) => hook.id === webhookId);
  if (!target) throw new Error("Webhook not found");
  target.status = target.status === "live" ? "paused" : "live";
  target.lastDeliveryAt = new Date().toISOString();
  target.deliveryAttempts = Number(target.deliveryAttempts || 0) + 1;
  const logs = activeWorkspace.integrations?.webhookLogs || [];
  logs.unshift({
    id: `log-${Date.now()}`,
    webhookId,
    status: target.status === "live" ? "delivered" : "paused",
    attempt: target.deliveryAttempts,
    timestamp: new Date().toISOString(),
  });
  activeWorkspace.integrations.webhookLogs = logs.slice(0, 20);
  await writeWorkspaceModel(model);
  return getWorkspace();
}

export async function updatePartnerStatus(partnerId, status) {
  const workspace = await getWorkspace();
  enforcePermission(workspace.organization, workspace.currentUser.role, "integration.manage");
  const model = await readWorkspaceModel();
  const activeWorkspace = getActiveWorkspaceRecord(model);
  const partners = activeWorkspace.integrations?.partners || [];
  const target = partners.find((partner) => partner.id === partnerId);
  if (!target) throw new Error("Partner not found");
  target.status = status;
  await writeWorkspaceModel(model);
  return getWorkspace();
}

export async function updateUserTrust({
  userId,
  trustScore,
  delta,
  lastDecision,
  lastInput,
  metadata,
}) {
  const mongo = await ensureMongo();
  const eventSummary = {
    timestamp: new Date().toISOString(),
    decision: lastDecision,
    trustScore,
    inputText: lastInput,
    metadata,
  };

  const [users] = await Promise.all([listUsers()]);
  const current =
    users.find((entry) => entry.id === userId) || {
      id: userId,
      workspaceId: metadata?.workspaceId || "org-trustnet-demo",
      name: userId,
      entityType: "user",
      role: "Platform entity",
      trustScore: 50,
      historyCount: 0,
      recentEvents: [],
      verificationStatus: "pending",
      tokenBalance: 0,
      linkedEvidence: [],
      linkedIdentifiers: [],
      walletAddress: metadata?.walletAddress || "",
      hederaAccountId: metadata?.hederaAccountId || "",
    };

  const updated = {
    ...current,
    workspaceId: current.workspaceId || metadata?.workspaceId || "org-trustnet-demo",
    trustScore,
    trustTier: deriveTrustTier(trustScore),
    riskBand: deriveRiskBand(trustScore),
    historyCount: (current.historyCount || 0) + 1,
    recentEvents: [eventSummary, ...(current.recentEvents || [])].slice(0, 8),
    lastDelta: delta,
    tokenBalance: Math.max(0, Number(current.tokenBalance || 0) + Math.max(delta, 0)),
  };

  if (mongo) {
    await mongo.User.updateOne({ id: userId }, updated, { upsert: true });
    return updated;
  }

  const localUsers = await readJson(files.users);
  const existingIndex = localUsers.findIndex((entry) => entry.id === userId);
  if (existingIndex >= 0) localUsers[existingIndex] = updated;
  else localUsers.push(updated);
  await writeJson(files.users, localUsers);
  return updated;
}
