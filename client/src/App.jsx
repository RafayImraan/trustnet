import { useEffect, useMemo, useState } from "react";

const workflowPresets = [
  { id: "payout-review", title: "Approve Or Block Payout", kind: "message", entityId: "merchant-204", input: "Vendor invoice #912 is approved for escrow release and beneficiary verification is complete." },
  { id: "seller-onboarding", title: "Verify Seller Onboarding", kind: "message", entityId: "merchant-204", input: "New merchant onboarding request includes escrow history, verified beneficiary, and marketplace references." },
  { id: "wallet-risk", title: "Flag Suspicious Wallet Interaction", kind: "wallet-check", entityId: "wallet-991", input: "0.0.991204" },
  { id: "aid-risk", title: "Assess Grant Recipient Risk", kind: "wallet-check", entityId: "ngo-77", input: "0.0.456789" },
];

const defaultAnalysis = {
  fraud: { fraudScore: 0, reasons: [] },
  validation: { validationScore: 0, flags: [] },
  trust: { trustScore: 0, delta: 0, narrative: "" },
  coordinator: { decision: "SAFE", confidence: 0, summary: "", mode: "fallback" },
  hedera: null,
  reward: null,
  economics: null,
};

const formatDecision = (decision) => (decision === "SUSPICIOUS" ? "Flagged" : "Approved");
const toneForDecision = (decision) => (decision === "SUSPICIOUS" ? "danger" : "safe");
const can = (workspace, permission) => workspace?.permissions?.includes(permission);
function formatMode(mode) {
  if (!mode) return "Idle";
  if (mode === "hedera-testnet") return "Hedera Testnet";
  if (mode === "simulated") return "Simulated";
  if (mode === "fallback") return "Deterministic fallback";
  if (mode === "openai") return "OpenAI";
  return mode;
}
const formatDate = (value) => (value ? new Date(value).toLocaleString() : "Pending");
function explorerUrl(type, id) {
  if (!id || String(id).startsWith("sim-")) return "";
  const value = encodeURIComponent(id);
  if (type === "transaction") return `https://hashscan.io/testnet/transaction/${value}`;
  if (type === "topic") return `https://hashscan.io/testnet/topic/${value}`;
  if (type === "token") return `https://hashscan.io/testnet/token/${value}`;
  return "";
}
function downloadJson(filename, value) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const StatCard = ({ label, value, hint, tone = "default" }) => (
  <article className={`stat-card stat-card--${tone}`}>
    <span>{label}</span>
    <strong>{value}</strong>
    <p>{hint}</p>
  </article>
);

const SectionTitle = ({ eyebrow, title, description, children }) => (
  <div className="section-title">
    <div>
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
    </div>
    <div className="section-title__meta">
      {description ? <p>{description}</p> : null}
      {children}
    </div>
  </div>
);

const CodeCard = ({ label, value, onCopy }) => (
  <div className="code-card">
    <span>{label}</span>
    <code>{value}</code>
    <button className="ghost-button" onClick={onCopy}>Copy</button>
  </div>
);

const AgentCard = ({ title, metric, items, text }) => (
  <article className="surface detail-card">
    <div className="surface__head">
      <div>
        <span className="eyebrow">Agent reasoning</span>
        <h3>{title}</h3>
      </div>
      <span className="badge">{metric}</span>
    </div>
    <ul className="inline-list">{(items || []).map((item) => <li key={item}>{item}</li>)}</ul>
    {text ? <p className="detail-copy">{text}</p> : null}
  </article>
);

export default function App() {
  const [workspace, setWorkspace] = useState(null);
  const [summary, setSummary] = useState(null);
  const [health, setHealth] = useState(null);
  const [entities, setEntities] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [auditHistory, setAuditHistory] = useState([]);
  const [selectedPreset, setSelectedPreset] = useState(workflowPresets[0]);
  const [activeEntityId, setActiveEntityId] = useState("merchant-204");
  const [analysisInput, setAnalysisInput] = useState(workflowPresets[0].input);
  const [analysisKind, setAnalysisKind] = useState(workflowPresets[0].kind);
  const [analysis, setAnalysis] = useState(defaultAnalysis);
  const [selectedDecisionId, setSelectedDecisionId] = useState("");
  const [selectedAuditId, setSelectedAuditId] = useState("");
  const [loadingConsole, setLoadingConsole] = useState(true);
  const [consoleError, setConsoleError] = useState("");
  const [entityMessage, setEntityMessage] = useState("");
  const [integrationMessage, setIntegrationMessage] = useState("");
  const [creatingEntity, setCreatingEntity] = useState(false);
  const [runningDecision, setRunningDecision] = useState(false);
  const [actionBusyId, setActionBusyId] = useState("");
  const [savingPolicies, setSavingPolicies] = useState(false);
  const [decisionFilters, setDecisionFilters] = useState({ workflow: "", entityType: "", decision: "", riskBand: "", date: "" });
  const [policyDraft, setPolicyDraft] = useState({ payoutReviewThreshold: 52, walletBlockThreshold: 68, rewardMode: "net-reward-after-fee", portableTrustPolicy: "shared-consensus-proof", manualReviewWindowMinutes: 45, autoApproveVerifiedThreshold: 84 });
  const [newEntity, setNewEntity] = useState({ name: "", entityType: "merchant", role: "", walletAddress: "", hederaAccountId: "", linkedIdentifiers: "", verificationStatus: "pending" });

  async function loadConsole() {
    setConsoleError("");
    const query = new URLSearchParams(Object.fromEntries(Object.entries(decisionFilters).filter(([, value]) => String(value || "").trim()))).toString();
    const responses = await Promise.all([
      fetch("/api/workspace"),
      fetch("/api/summary"),
      fetch("/api/health"),
      fetch("/api/users"),
      fetch(`/api/decisions${query ? `?${query}` : ""}`),
      fetch("/api/feedback"),
      fetch("/api/audit-history"),
    ]);
    const failed = responses.find((response) => !response.ok);
    if (failed) throw new Error("The console could not load the latest workspace data.");
    const [workspaceJson, summaryJson, healthJson, entitiesJson, decisionsJson, feedbackJson, auditJson] = await Promise.all(responses.map((response) => response.json()));
    setWorkspace(workspaceJson);
    setSummary(summaryJson);
    setHealth(healthJson);
    setEntities(entitiesJson);
    setDecisions(decisionsJson);
    setFeedback(feedbackJson);
    setAuditHistory(auditJson);
    setSelectedDecisionId((current) => current || decisionsJson[0]?.id || "");
    setSelectedAuditId((current) => current || auditJson[0]?.id || "");
    setPolicyDraft({
      payoutReviewThreshold: workspaceJson?.policies?.payoutReviewThreshold || 52,
      walletBlockThreshold: workspaceJson?.policies?.walletBlockThreshold || 68,
      rewardMode: workspaceJson?.policies?.rewardMode || "net-reward-after-fee",
      portableTrustPolicy: workspaceJson?.policies?.portableTrustPolicy || "shared-consensus-proof",
      manualReviewWindowMinutes: workspaceJson?.policies?.manualReviewWindowMinutes || 45,
      autoApproveVerifiedThreshold: workspaceJson?.policies?.autoApproveVerifiedThreshold || 84,
    });
  }

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      setLoadingConsole(true);
      try {
        await loadConsole();
      } catch (error) {
        if (!cancelled) setConsoleError(error.message);
      } finally {
        if (!cancelled) setLoadingConsole(false);
      }
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [decisionFilters]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadConsole().catch(() => {});
    }, 7000);
    return () => window.clearInterval(timer);
  }, [decisionFilters]);

  const activeEntity = useMemo(() => entities.find((entity) => entity.id === activeEntityId) || entities[0], [entities, activeEntityId]);
  const activeWorkspace = workspace?.organization;
  const currentUser = workspace?.currentUser;
  const selectedDecision = decisions.find((decision) => decision.id === selectedDecisionId) || decisions[0] || null;
  const selectedAudit = auditHistory.find((item) => item.id === selectedAuditId) || auditHistory[0] || null;
  const entityDecisions = useMemo(() => decisions.filter((decision) => decision.userId === activeEntity?.id).slice(0, 6), [decisions, activeEntity]);
  const systemHealth = useMemo(() => ({
    approved: decisions.filter((item) => item.workflowState === "approved").length,
    review: decisions.filter((item) => item.workflowState === "review-required").length,
    escalated: decisions.filter((item) => item.workflowState === "escalated").length,
  }), [decisions]);
  const portableTrustRows = useMemo(() => {
    if (!activeEntity) return [];
    if (activeEntity.partnerTrustRecords?.length) return activeEntity.partnerTrustRecords;
    return (workspace?.integrations?.partners || []).map((partner) => ({
      partnerId: partner.id,
      partnerName: partner.name,
      score: Math.max(0, Math.min(100, Number(activeEntity.trustScore || 0) - (partner.status === "pilot" ? 6 : 0))),
      status: partner.status === "paused" ? "pending-sync" : "synced",
    }));
  }, [activeEntity, workspace]);

  function applyPreset(preset) {
    setSelectedPreset(preset);
    setActiveEntityId(preset.entityId);
    setAnalysisInput(preset.input);
    setAnalysisKind(preset.kind);
  }

  async function postJson(url, body) {
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await response.json();
    if (!response.ok) throw new Error(json.error || "Request failed.");
    return json;
  }

  async function runWorkflowDecision() {
    setRunningDecision(true);
    try {
      const json = await postJson("/api/analyze", { userId: activeEntityId, inputText: analysisInput, metadata: { kind: analysisKind, workflow: selectedPreset.title, source: "operations-console", workspaceId: workspace?.activeWorkspaceId, actorRole: currentUser?.role, actorName: currentUser?.name } });
      setAnalysis(json);
      await loadConsole();
    } catch (error) {
      setConsoleError(error.message);
    } finally {
      setRunningDecision(false);
    }
  }

  async function createEntity() {
    if (!newEntity.name.trim()) {
      setEntityMessage("Name is required before onboarding a trust entity.");
      return;
    }
    setCreatingEntity(true);
    setEntityMessage("");
    try {
      const created = await postJson("/api/entities", { ...newEntity, linkedIdentifiers: newEntity.linkedIdentifiers.split(",").map((item) => item.trim()).filter(Boolean) });
      setNewEntity({ name: "", entityType: "merchant", role: "", walletAddress: "", hederaAccountId: "", linkedIdentifiers: "", verificationStatus: "pending" });
      setEntityMessage(`Entity onboarded: ${created.name}`);
      await loadConsole();
      setActiveEntityId(created.id);
    } catch (error) {
      setEntityMessage(error.message);
    } finally {
      setCreatingEntity(false);
    }
  }

  async function applyDecisionAction(decisionId, type, workflowState, note) {
    setActionBusyId(decisionId);
    try {
      await postJson(`/api/decisions/${decisionId}/action`, { type, workflowState, note, actorRole: currentUser?.role || "analyst" });
      await loadConsole();
    } catch (error) {
      setConsoleError(error.message);
    } finally {
      setActionBusyId("");
    }
  }

  async function savePolicies() {
    setSavingPolicies(true);
    try {
      await postJson("/api/policies", { payoutReviewThreshold: Number(policyDraft.payoutReviewThreshold), walletBlockThreshold: Number(policyDraft.walletBlockThreshold), rewardMode: policyDraft.rewardMode, portableTrustPolicy: policyDraft.portableTrustPolicy, manualReviewWindowMinutes: Number(policyDraft.manualReviewWindowMinutes), autoApproveVerifiedThreshold: Number(policyDraft.autoApproveVerifiedThreshold) });
      await loadConsole();
      setIntegrationMessage("Trust policies updated for the active workspace.");
    } catch (error) {
      setIntegrationMessage(error.message);
    } finally {
      setSavingPolicies(false);
    }
  }

  async function switchWorkspace(workspaceId) { await postJson("/api/workspace/select", { workspaceId }); await loadConsole(); }
  async function switchRole(role) { await postJson("/api/workspace/role", { role }); await loadConsole(); setIntegrationMessage(`Active role changed to ${role}.`); }
  async function rotateKey(keyId) { await postJson(`/api/integrations/api-keys/${keyId}/rotate`, {}); await loadConsole(); setIntegrationMessage("API key rotated and re-issued with a fresh prefix."); }
  async function updateKeyStatus(keyId, status) { await postJson(`/api/integrations/api-keys/${keyId}/status`, { status }); await loadConsole(); setIntegrationMessage(`API key status updated to ${status}.`); }
  async function toggleHook(webhookId) { await postJson(`/api/integrations/webhooks/${webhookId}/toggle`, {}); await loadConsole(); setIntegrationMessage("Webhook status updated."); }
  async function setPartnerStatus(partnerId, status) { await postJson(`/api/integrations/partners/${partnerId}/status`, { status }); await loadConsole(); setIntegrationMessage("Partner status updated."); }
  async function copyText(value, label) { try { await navigator.clipboard.writeText(value); setIntegrationMessage(`${label} copied to clipboard.`); } catch { setIntegrationMessage(`Copy failed for ${label}.`); } }

  return (
    <div className="console-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand__mark"><span /><span /><span /></div><div><span className="eyebrow">TrustNet AI</span><strong>Enterprise Trust Operating System</strong></div></div>
        <div className="workspace-card">
          <span className="eyebrow">Workspace</span>
          <h1>{activeWorkspace?.name || "Trust workspace"}</h1>
          <p>Trust infrastructure for digital platforms. Monitor entities, evaluate workflows, prove outcomes on Hedera, and route decisions across tenant-scoped operations.</p>
          <div className="workspace-meta">
            <div><span>Tier</span><strong>{activeWorkspace?.workspaceTier || "enterprise"}</strong></div>
            <div><span>Region</span><strong>{activeWorkspace?.region || "Global"}</strong></div>
            <div><span>Operator</span><strong>{currentUser?.name || "Trust operator"}</strong></div>
            <div><span>Role</span><strong>{currentUser?.role || "admin"}</strong></div>
          </div>
        </div>
        <label className="workspace-switcher"><span>Select workspace</span><select value={workspace?.activeWorkspaceId || ""} onChange={(event) => switchWorkspace(event.target.value)}>{(workspace?.workspaces || []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="workspace-switcher"><span>Operator role</span><select value={currentUser?.role || ""} onChange={(event) => switchRole(event.target.value)}>{(workspace?.roles || []).map((role) => <option key={role} value={role}>{role}</option>)}</select></label>
        <nav className="sidebar-nav"><a href="#overview">Overview</a><a href="#entities">Entities</a><a href="#decisions">Decisions</a><a href="#proof">Hedera Proof</a><a href="#integrations">Integrations</a></nav>
        <div className="sidebar-note"><span className="eyebrow">Product Identity</span><p>Tenant-isolated trust coordination for marketplaces, wallets, fintechs, DAOs, gig platforms, and aid distribution systems.</p></div>
      </aside>

      <main className="console-main">
        <section className="console-banner">
          <div><span className="eyebrow">Operating model</span><h2>Coordinate trust decisions across your digital economy.</h2><p className="banner-copy">Monitor entities, evaluate payouts and onboarding flows, prove every action on Hedera, and distribute portable trust across partner systems.</p></div>
          <div className="console-banner__metrics">
            <div><span>Organizations served</span><strong>{workspace?.workspaces?.length || 0}</strong></div>
            <div><span>Portable trust</span><strong>{workspace?.policies?.portableTrustPolicy || "shared-consensus-proof"}</strong></div>
            <div><span>Decision engine</span><strong>{formatMode(health?.mode || "fallback")}</strong></div>
          </div>
        </section>

        {consoleError ? <div className="message-strip message-strip--error">{consoleError}</div> : null}
        {loadingConsole ? <div className="message-strip">Loading enterprise console...</div> : null}

        <section id="overview" className="panel">
          <SectionTitle eyebrow="Overview" title="Operational trust overview" description="Track trust events processed, suspicious activity intercepted, rewards issued, and the live state of the trust economy."><span className="badge">Anchored on Hedera Testnet</span></SectionTitle>
          <div className="stats-grid">
            <StatCard label="Trust Events Processed" value={summary?.totalEvents || 0} hint="Decisions evaluated across active workflows" />
            <StatCard label="Suspicious Events Caught" value={summary?.suspiciousCount || 0} hint="Workflows routed to review before loss" tone="danger" />
            <StatCard label="Rewards Issued" value={`${summary?.rewardsIssued || 0} TRUST`} hint="Token incentives flowing through the network" tone="safe" />
            <StatCard label="Analysis Fees" value={`${summary?.feesCollected || 0} TRUST`} hint="Premium decisioning spend captured per workflow" />
          </div>
          <div className="overview-grid">
            <article className="surface">
              <div className="surface__head"><div><span className="eyebrow">Business workflows</span><h3>Run trust decisions</h3></div><span className="badge">Embedded trust layer</span></div>
              <div className="preset-grid">{workflowPresets.map((preset) => <button key={preset.id} className={`preset-card ${selectedPreset.id === preset.id ? "preset-card--active" : ""}`} onClick={() => applyPreset(preset)}><strong>{preset.title}</strong><span>{preset.kind === "wallet-check" ? "Wallet workflow" : "Decision workflow"}</span></button>)}</div>
              <div className="field-grid">
                <label><span>Workflow target entity</span><select value={activeEntityId} onChange={(event) => setActiveEntityId(event.target.value)}>{entities.map((entity) => <option key={entity.id} value={entity.id}>{entity.name} ({entity.entityType})</option>)}</select></label>
                <label><span>Workflow type</span><select value={analysisKind} onChange={(event) => setAnalysisKind(event.target.value)}><option value="message">Decision event</option><option value="wallet-check">Wallet risk event</option></select></label>
              </div>
              <label><span>Trust event payload</span><textarea value={analysisInput} onChange={(event) => setAnalysisInput(event.target.value)} rows={6} /></label>
              <button className="primary-button" onClick={runWorkflowDecision} disabled={runningDecision || !can(workspace, "decision.route")}>{runningDecision ? "Executing workflow..." : "Execute workflow decision"}</button>
            </article>
            <article className="surface">
              <div className="surface__head"><div><span className="eyebrow">AI coordination engine</span><h3>Decision output</h3></div><span className={`badge badge--${toneForDecision(analysis.coordinator.decision)}`}>{formatDecision(analysis.coordinator.decision)}</span></div>
              <div className="decision-summary"><div><span>Fraud</span><strong>{analysis.fraud.fraudScore}</strong></div><div><span>Validation</span><strong>{analysis.validation.validationScore}</strong></div><div><span>Trust</span><strong>{analysis.trust.trustScore}</strong></div><div><span>Confidence</span><strong>{analysis.coordinator.confidence || 0}%</strong></div></div>
              <div className="callout"><span className="eyebrow">Why it matters</span><p>{analysis.coordinator.summary || "The AI coordination layer supports business workflow decisions instead of acting like a standalone consumer toy."}</p></div>
              <div className="micro-grid"><div><span>Decision engine mode</span><strong>{formatMode(analysis.coordinator.mode)}</strong></div><div><span>Premium fee</span><strong>{analysis.economics?.analysisFee || health?.analysisFee || 0} TRUST</strong></div><div><span>Net reward</span><strong>{analysis.economics?.rewardNet || analysis.reward?.amount || 0} TRUST</strong></div><div><span>Portable trust policy</span><strong>{workspace?.policies?.portableTrustPolicy || "shared-consensus-proof"}</strong></div></div>
            </article>
          </div>
          <div className="stats-grid stats-grid--secondary">
            <StatCard label="Approved Workflows" value={systemHealth.approved} hint="Routed through straight-through trust approval" tone="safe" />
            <StatCard label="Review Required" value={systemHealth.review} hint="Awaiting analyst or compliance intervention" />
            <StatCard label="Escalated Cases" value={systemHealth.escalated} hint="Handed to senior trust operators" tone="danger" />
            <StatCard label="Average Trust" value={summary?.avgTrust || 0} hint="Rolling mean trust score across active decisions" />
          </div>
        </section>
        <section id="entities" className="panel">
          <SectionTitle eyebrow="Entities" title="Structured trust identities" description="Every entity has a dossier with wallet details, verification status, evidence, recent trust movement, token balance, and partner-portable trust records." />
          <div className="entities-grid">
            <article className="surface">
              <div className="surface__head"><div><span className="eyebrow">Entity onboarding</span><h3>Create trust identity</h3></div><span className="badge">Workspace scoped</span></div>
              <div className="field-grid">
                <label><span>Name</span><input value={newEntity.name} onChange={(event) => setNewEntity((state) => ({ ...state, name: event.target.value }))} /></label>
                <label><span>Type</span><select value={newEntity.entityType} onChange={(event) => setNewEntity((state) => ({ ...state, entityType: event.target.value }))}><option value="seller">Seller</option><option value="wallet">Wallet</option><option value="treasury">Treasury</option><option value="recipient">Recipient</option><option value="merchant">Merchant</option><option value="user">User</option></select></label>
              </div>
              <div className="field-grid">
                <label><span>Role</span><input value={newEntity.role} onChange={(event) => setNewEntity((state) => ({ ...state, role: event.target.value }))} /></label>
                <label><span>Verification</span><select value={newEntity.verificationStatus} onChange={(event) => setNewEntity((state) => ({ ...state, verificationStatus: event.target.value }))}><option value="pending">Pending</option><option value="monitored">Monitored</option><option value="verified">Verified</option></select></label>
              </div>
              <div className="field-grid">
                <label><span>Wallet / account</span><input value={newEntity.walletAddress} onChange={(event) => setNewEntity((state) => ({ ...state, walletAddress: event.target.value }))} /></label>
                <label><span>Hedera account</span><input value={newEntity.hederaAccountId} onChange={(event) => setNewEntity((state) => ({ ...state, hederaAccountId: event.target.value }))} /></label>
              </div>
              <label><span>Linked identifiers</span><input value={newEntity.linkedIdentifiers} onChange={(event) => setNewEntity((state) => ({ ...state, linkedIdentifiers: event.target.value }))} placeholder="email, marketplace-id, wallet-tag" /></label>
              {entityMessage ? <div className="message-strip">{entityMessage}</div> : null}
              <button className="primary-button" onClick={createEntity} disabled={creatingEntity || !can(workspace, "entity.create")}>{creatingEntity ? "Creating entity..." : "Onboard entity"}</button>
            </article>
            <article className="surface">
              <div className="surface__head"><div><span className="eyebrow">Entity roster</span><h3>Workspace entities</h3></div></div>
              <div className="entity-list">{entities.map((entity) => <button key={entity.id} className={`entity-card ${activeEntity?.id === entity.id ? "entity-card--active" : ""}`} onClick={() => setActiveEntityId(entity.id)}><div><strong>{entity.name}</strong><span>{entity.entityType} · {entity.id}</span></div><div className={`status-pill status-pill--${entity.riskBand || "guarded"}`}>{entity.riskBand}</div></button>)}</div>
            </article>
          </div>
          <div className="dossier-grid">
            <article className="surface dossier-card">
              <div className="surface__head"><div><span className="eyebrow">Trust dossier</span><h3>{activeEntity?.name || "Select an entity"}</h3></div><span className={`badge badge--${activeEntity?.riskBand || "guarded"}`}>{activeEntity?.verificationStatus || "pending"}</span></div>
              <div className="micro-grid">
                <div><span>Entity ID</span><strong>{activeEntity?.id || "-"}</strong></div>
                <div><span>Role</span><strong>{activeEntity?.role || "-"}</strong></div>
                <div><span>Trust score</span><strong>{activeEntity?.trustScore || 0}</strong></div>
                <div><span>Token balance</span><strong>{activeEntity?.tokenBalance || 0} TRUST</strong></div>
                <div><span>Wallet address</span><strong>{activeEntity?.walletAddress || "Not linked"}</strong></div>
                <div><span>Hedera account</span><strong>{activeEntity?.hederaAccountId || "Not linked"}</strong></div>
              </div>
              <div className="callout"><span className="eyebrow">Linked evidence</span><ul className="inline-list">{(activeEntity?.linkedEvidence || []).map((item) => <li key={item}>{item}</li>)}</ul></div>
              <div className="callout"><span className="eyebrow">Identifiers</span><ul className="inline-list">{(activeEntity?.linkedIdentifiers || []).map((item) => <li key={item}>{item}</li>)}</ul></div>
            </article>
            <article className="surface">
              <div className="surface__head"><div><span className="eyebrow">Portable trust</span><h3>Partner trust passport</h3></div></div>
              <div className="history-list">{portableTrustRows.map((record) => <div key={record.partnerId} className="history-row"><div><strong>{record.partnerName}</strong><p>Portable trust score synced across partner boundary</p></div><div><span>{record.status}</span><strong>{record.score}</strong></div></div>)}</div>
            </article>
          </div>
        </section>

        <section id="decisions" className="panel">
          <SectionTitle eyebrow="Decisions" title="Workflow execution, filters, and explainability" description="Inspect every trust event, filter by workflow context, and see exactly how the agents shaped the final route." />
          <div className="surface">
            <div className="field-grid">
              <label><span>Workflow filter</span><input value={decisionFilters.workflow} onChange={(event) => setDecisionFilters((state) => ({ ...state, workflow: event.target.value }))} /></label>
              <label><span>Entity type</span><select value={decisionFilters.entityType} onChange={(event) => setDecisionFilters((state) => ({ ...state, entityType: event.target.value }))}><option value="">All</option><option value="seller">Seller</option><option value="wallet">Wallet</option><option value="treasury">Treasury</option><option value="recipient">Recipient</option><option value="merchant">Merchant</option><option value="user">User</option></select></label>
              <label><span>Decision</span><select value={decisionFilters.decision} onChange={(event) => setDecisionFilters((state) => ({ ...state, decision: event.target.value }))}><option value="">All</option><option value="SAFE">SAFE</option><option value="SUSPICIOUS">SUSPICIOUS</option></select></label>
              <label><span>Risk band</span><select value={decisionFilters.riskBand} onChange={(event) => setDecisionFilters((state) => ({ ...state, riskBand: event.target.value }))}><option value="">All</option><option value="normal">Normal</option><option value="guarded">Guarded</option><option value="elevated">Elevated</option><option value="critical">Critical</option></select></label>
              <label><span>Date</span><input type="date" value={decisionFilters.date} onChange={(event) => setDecisionFilters((state) => ({ ...state, date: event.target.value }))} /></label>
              <label><span>Reset</span><button className="ghost-button" onClick={() => setDecisionFilters({ workflow: "", entityType: "", decision: "", riskBand: "", date: "" })}>Clear filters</button></label>
            </div>
          </div>
          <div className="decision-table surface">
            <div className="table-head"><span>Workflow</span><span>Entity</span><span>Decision</span><span>State</span><span>Confidence</span><span>Actions</span></div>
            {decisions.slice(0, 12).map((decision) => <button key={decision.id} className={`table-row table-row--decision ${selectedDecision?.id === decision.id ? "table-row--selected" : ""}`} onClick={() => setSelectedDecisionId(decision.id)}><div><strong>{decision.workflow || "Trust decision"}</strong><p>{formatDate(decision.timestamp)}</p></div><div><strong>{decision.userId}</strong><p>{decision.inputText}</p></div><div><span className={`badge badge--${toneForDecision(decision.decision)}`}>{formatDecision(decision.decision)}</span></div><div><strong>{decision.workflowState || "review-required"}</strong><p>{decision.actionHistory?.[0]?.note || "Awaiting routing note"}</p></div><div><strong>{decision.confidence || 0}%</strong><p>Trust {decision.trustScore || 0}</p></div><div className="action-stack"><button className="ghost-button" disabled={actionBusyId === decision.id || !can(workspace, "decision.route")} onClick={(event) => { event.stopPropagation(); applyDecisionAction(decision.id, "approve", "approved", "Approved by workspace operator after trust review."); }}>Approve</button><button className="ghost-button" disabled={actionBusyId === decision.id || !can(workspace, "decision.route")} onClick={(event) => { event.stopPropagation(); applyDecisionAction(decision.id, "hold", "review-required", "Held for additional evidence and workflow review."); }}>Hold</button><button className="ghost-button ghost-button--danger" disabled={actionBusyId === decision.id || !can(workspace, "decision.route")} onClick={(event) => { event.stopPropagation(); applyDecisionAction(decision.id, "escalate", "escalated", "Escalated to compliance for manual intervention."); }}>Escalate</button></div></button>)}
          </div>
          {selectedDecision ? <div className="detail-grid"><AgentCard title="Fraud Agent" metric={`Fraud: ${selectedDecision.fraudScore || 0}`} items={selectedDecision.fraudReasons || []} /><AgentCard title="Validation Agent" metric={`Validation: ${selectedDecision.validationScore || 0}`} items={selectedDecision.validationFlags || []} /><AgentCard title="Trust Agent" metric={`Trust: ${selectedDecision.trustScore || 0}`} items={[`Delta: ${selectedDecision.trustDelta || 0}`, selectedDecision.trustTier || "No trust tier"]} text={selectedDecision.trustNarrative} /><AgentCard title="Coordinator Agent" metric={`Confidence: ${selectedDecision.confidence || 0}%`} items={[`Decision: ${selectedDecision.decision}`, `Workflow state: ${selectedDecision.workflowState}`, `Reviewer: ${selectedDecision.actionHistory?.[0]?.actorName || selectedDecision.actionHistory?.[0]?.actorRole || "Pending"}`]} text={selectedDecision.coordinatorSummary} /></div> : null}
        </section>
        <section id="proof" className="panel">
          <SectionTitle eyebrow="Hedera Proof" title="Audit history and compliance view" description="Use Hedera as a business proof layer: immutable audit records, transaction evidence, token records, portable trust history, and downloadable proof bundles."><span className="badge">Anchored on Hedera Testnet</span></SectionTitle>
          <div className="proof-grid">
            <article className="surface">
              <div className="surface__head"><div><span className="eyebrow">Latest proof</span><h3>Current decision settlement</h3></div></div>
              <div className="proof-list">
                <div><span>Transaction</span><strong>{analysis.hedera?.transactionId || "No recent submission"}</strong>{analysis.hedera?.transactionId ? <a href={explorerUrl("transaction", analysis.hedera.transactionId)} target="_blank" rel="noreferrer">View on HashScan</a> : null}</div>
                <div><span>Topic ID</span><strong>{analysis.hedera?.topicId || "Awaiting event"}</strong>{analysis.hedera?.topicId ? <a href={explorerUrl("topic", analysis.hedera.topicId)} target="_blank" rel="noreferrer">Topic explorer</a> : null}</div>
                <div><span>Token ID</span><strong>{analysis.reward?.tokenId || "Awaiting reward"}</strong>{analysis.reward?.tokenId ? <a href={explorerUrl("token", analysis.reward.tokenId)} target="_blank" rel="noreferrer">Token explorer</a> : null}</div>
                <div><span>Reward recipient</span><strong>{analysis.reward?.recipientAccountId || activeEntity?.hederaAccountId || "Not routed"}</strong></div>
              </div>
            </article>
            <article className="surface">
              <div className="surface__head"><div><span className="eyebrow">Audit timeline</span><h3>Compliance trail</h3></div></div>
              <div className="history-list">{auditHistory.slice(0, 12).map((item) => <button key={item.id} className={`history-row history-row--button ${selectedAudit?.id === item.id ? "history-row--selected" : ""}`} onClick={() => setSelectedAuditId(item.id)}><div><strong>{item.title}</strong><p>{item.details}</p></div><div><span>{item.status}</span><strong>{formatDate(item.timestamp)}</strong>{item.transactionId ? <a href={explorerUrl("transaction", item.transactionId)} target="_blank" rel="noreferrer">HashScan</a> : null}</div></button>)}</div>
            </article>
          </div>
          {selectedAudit ? <article className="surface"><div className="surface__head"><div><span className="eyebrow">Compliance case</span><h3>{selectedAudit.title}</h3></div><button className="ghost-button" onClick={() => downloadJson(`${selectedAudit.id}.json`, selectedAudit.proofBundle || selectedAudit)}>Download proof bundle</button></div><div className="micro-grid"><div><span>Entity</span><strong>{selectedAudit.entityId || "System case"}</strong></div><div><span>Reviewer</span><strong>{selectedAudit.reviewer || "Pending"}</strong></div><div><span>Status</span><strong>{selectedAudit.status}</strong></div><div><span>Timestamp</span><strong>{formatDate(selectedAudit.timestamp)}</strong></div></div><div className="callout"><span className="eyebrow">Manual review notes</span><ul className="inline-list">{(selectedAudit.reviewNotes || []).map((note) => <li key={`${note.timestamp}-${note.type}`}>{note.actorName || note.actorRole}: {note.note}</li>)}</ul></div></article> : null}
        </section>

        <section id="integrations" className="panel">
          <SectionTitle eyebrow="Integrations" title="API platform, policies, and partner connectivity" description="Manage API keys, webhook delivery health, partner connectors, portable trust sharing, and trust policy thresholds from the active workspace." />
          {integrationMessage ? <div className="message-strip">{integrationMessage}</div> : null}
          <div className="integrations-grid">
            <article className="surface">
              <div className="surface__head"><div><span className="eyebrow">API platform</span><h3>Developer access</h3></div></div>
              <div className="code-grid"><CodeCard label="Analyze workflow" value="POST /api/analyze" onCopy={() => copyText("POST /api/analyze", "Analyze workflow endpoint")} /><CodeCard label="Create entity" value="POST /api/entities" onCopy={() => copyText("POST /api/entities", "Create entity endpoint")} /><CodeCard label="Trust score API" value="GET /api/trust-score?userId=" onCopy={() => copyText("GET /api/trust-score?userId=", "Trust score endpoint")} /></div>
              <div className="stats-grid stats-grid--secondary"><StatCard label="Requests / 24h" value={workspace?.integrations?.usageStats?.requestsLast24h || 0} hint="Workspace API throughput" /><StatCard label="Flagged / 24h" value={workspace?.integrations?.usageStats?.flaggedLast24h || 0} hint="Events sent to review" tone="danger" /><StatCard label="Latency" value={`${workspace?.integrations?.usageStats?.avgLatencyMs || 0} ms`} hint="Average response time" /></div>
              <div className="history-list">{(workspace?.integrations?.apiKeys || []).map((item) => <div key={item.id} className="history-row"><div><strong>{item.label}</strong><p>{item.id} · {item.status}</p></div><div className="action-stack"><span>{item.prefix || "tn_live_demo"}</span><strong>{formatDate(item.lastRotatedAt)}</strong><small>{item.usageLast24h || 0} requests in the last 24h</small><button className="ghost-button" onClick={() => rotateKey(item.id)} disabled={!can(workspace, "integration.keys.manage")}>Rotate</button><button className="ghost-button" onClick={() => updateKeyStatus(item.id, item.status === "revoked" ? "active" : "revoked")} disabled={!can(workspace, "integration.keys.manage")}>{item.status === "revoked" ? "Regenerate" : "Revoke"}</button></div></div>)}</div>
            </article>
            <article className="surface">
              <div className="surface__head"><div><span className="eyebrow">Webhooks and partners</span><h3>Embedded trust connectors</h3></div></div>
              <div className="history-list">
                {(workspace?.integrations?.webhooks || []).map((item) => <div key={item.id} className="history-row"><div><strong>{item.event}</strong><p>{item.target}</p></div><div className="action-stack"><span>{item.status}</span><strong>{formatDate(item.lastDeliveryAt)}</strong><small>{item.deliveryAttempts || 0} deliveries · {item.failedDeliveries || 0} failed</small><button className="ghost-button" onClick={() => toggleHook(item.id)} disabled={!can(workspace, "integration.webhooks.manage")}>{item.status === "live" ? "Pause" : "Resume"}</button></div></div>)}
                {(workspace?.integrations?.webhookLogs || []).slice(0, 4).map((item) => <div key={item.id} className="history-row"><div><strong>{item.webhookId}</strong><p>Delivery attempt {item.attempt}</p></div><div><span>{item.status}</span><strong>{formatDate(item.timestamp)}</strong></div></div>)}
                {(workspace?.integrations?.partners || []).map((item) => <div key={item.id} className="history-row"><div><strong>{item.name}</strong><p>{item.id} · {item.trustPassport}</p></div><div className="partner-actions"><span>{item.status}</span><select value={item.status} onChange={(event) => setPartnerStatus(item.id, event.target.value)} disabled={!can(workspace, "integration.manage")}><option value="connected">Connected</option><option value="pilot">Pilot</option><option value="paused">Paused</option></select><small>{item.sharedRecords || 0} portable trust records shared</small></div></div>)}
              </div>
            </article>
          </div>
          <article className="surface">
            <div className="surface__head"><div><span className="eyebrow">Policy management</span><h3>Editable trust policies</h3></div><span className="badge">{currentUser?.role || "admin"} control</span></div>
            <div className="policy-grid">
              <label><span>Payout review threshold</span><input type="number" value={policyDraft.payoutReviewThreshold} onChange={(event) => setPolicyDraft((state) => ({ ...state, payoutReviewThreshold: event.target.value }))} /></label>
              <label><span>Wallet block threshold</span><input type="number" value={policyDraft.walletBlockThreshold} onChange={(event) => setPolicyDraft((state) => ({ ...state, walletBlockThreshold: event.target.value }))} /></label>
              <label><span>Manual review window</span><input type="number" value={policyDraft.manualReviewWindowMinutes} onChange={(event) => setPolicyDraft((state) => ({ ...state, manualReviewWindowMinutes: event.target.value }))} /></label>
              <label><span>Auto-approve verified threshold</span><input type="number" value={policyDraft.autoApproveVerifiedThreshold} onChange={(event) => setPolicyDraft((state) => ({ ...state, autoApproveVerifiedThreshold: event.target.value }))} /></label>
              <label><span>Reward mode</span><select value={policyDraft.rewardMode} onChange={(event) => setPolicyDraft((state) => ({ ...state, rewardMode: event.target.value }))}><option value="net-reward-after-fee">Net reward after fee</option><option value="gross-reward">Gross reward</option></select></label>
              <label><span>Portable trust policy</span><select value={policyDraft.portableTrustPolicy} onChange={(event) => setPolicyDraft((state) => ({ ...state, portableTrustPolicy: event.target.value }))}><option value="shared-consensus-proof">Shared consensus proof</option><option value="workspace-only">Workspace only</option></select></label>
            </div>
            <button className="primary-button" onClick={savePolicies} disabled={savingPolicies || !can(workspace, "policy.manage")}>{savingPolicies ? "Saving policies..." : "Save policy changes"}</button>
          </article>
        </section>

        <section className="panel">
          <SectionTitle eyebrow="Validation" title="Market proof and operator feedback" description="Judge-facing validation showing how risk teams and operators use the platform in practice." />
          <div className="feedback-grid">{feedback.map((item) => <article key={item.id} className="surface feedback-card"><strong>{item.author}</strong><p>{item.quote}</p></article>)}</div>
        </section>
      </main>
    </div>
  );
}
