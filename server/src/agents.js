import { runStructuredAgent } from "./openai.js";

const scamWords = [
  "urgent",
  "verify now",
  "seed phrase",
  "wallet connect",
  "airdrop",
  "claim now",
  "free money",
  "password",
  "otp",
  "wire transfer",
  "guaranteed",
  "limited time",
  "suspend",
  "unlock",
  "claim reward",
];

const trustedWords = [
  "invoice",
  "escrow",
  "beneficiary",
  "registry",
  "compliance",
  "verified",
  "approved",
  "settlement",
  "partner",
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function countMatches(text, patterns) {
  return patterns.reduce(
    (count, pattern) => count + (text.includes(pattern) ? 1 : 0),
    0
  );
}

function scoreAllCaps(text) {
  const letters = text.replace(/[^a-z]/gi, "");
  if (!letters) return 0;
  const upper = letters.replace(/[^A-Z]/g, "").length;
  return upper / letters.length > 0.45 ? 12 : 0;
}

function detectWalletLike(text) {
  return /(0x[a-fA-F0-9]{40}|(?:0\.0\.)?\d{4,})/.test(text);
}

function linkCount(text) {
  return (text.match(/https?:\/\//g) || []).length;
}

function punctuationPressure(text) {
  return (text.match(/[!?]/g) || []).length >= 3 ? 8 : 0;
}

export async function runFraudAgent({ userId, inputText, metadata }) {
  const normalized = inputText.toLowerCase();

  const fallback = () => {
    let score = 18;
    const reasons = [];
    const keywordHits = countMatches(normalized, scamWords);
    const trustedHits = countMatches(normalized, trustedWords);

    if (keywordHits > 0) {
      score += keywordHits * 11;
      reasons.push("High-risk phishing language detected");
    }

    if (linkCount(normalized) > 1) {
      score += 14;
      reasons.push("Contains multiple outbound links");
    }

    if (/wallet|account|security|restore|suspended|airdrop/i.test(inputText) && linkCount(normalized)) {
      score += 12;
      reasons.push("Sensitive account language paired with an outbound action");
    }

    if (/\$\d+|guaranteed|instant/i.test(inputText)) {
      score += 10;
      reasons.push("Financial pressure or guaranteed outcome language");
    }

    if (scoreAllCaps(inputText) > 0) {
      score += scoreAllCaps(inputText);
      reasons.push("Aggressive formatting pattern");
    }

    if (punctuationPressure(inputText) > 0) {
      score += punctuationPressure(inputText);
      reasons.push("Escalation punctuation pattern");
    }

    if (detectWalletLike(inputText) || metadata.kind === "wallet-check") {
      score += 6;
      reasons.push("Wallet-targeted interaction pattern");
    }

    if (trustedHits > 1 && keywordHits === 0) {
      score -= 10;
      reasons.push("Contains credible business-context language");
    }

    if (/gift card|telegram|whatsapp|dm me|secret|recovery/i.test(inputText)) {
      score += 16;
      reasons.push("Off-platform payment or secret-sharing signal");
    }

    return {
      fraudScore: clamp(score, 0, 100),
      reasons: reasons.length ? reasons : ["No critical fraud pattern found"],
    };
  };

  return runStructuredAgent({
    name: "Fraud Agent",
    systemPrompt:
      "You are the Fraud Agent in a decentralized trust network. Detect scam likelihood based on phishing language, coercion, deception, and wallet targeting.",
    schemaHint: '{"fraudScore":0,"reasons":["string"]}',
    input: { userId, inputText, metadata },
    fallback,
  });
}

export async function runValidationAgent({
  userId,
  inputText,
  metadata,
  fraudScore,
  profile,
}) {
  const fallback = () => {
    let score = 86 - Math.round(fraudScore * 0.35);
    const flags = [];
    const baselineTrust = profile?.trustScore ?? 58;

    const recentInputs = (profile?.recentEvents || []).map((event) =>
      String(event.inputText || "").toLowerCase()
    );

    if (recentInputs.includes(inputText.toLowerCase())) {
      score -= 18;
      flags.push("Duplicate payload matches prior submission");
    }

    if (profile?.historyCount > 10 && fraudScore < 25) {
      score += 6;
      flags.push("Behavior aligns with stable historical activity");
    }

    if (baselineTrust >= 80 && fraudScore < 30) {
      score += 5;
      flags.push("High-trust baseline supports authenticity");
    }

    if (inputText.length < 12) {
      score -= 8;
      flags.push("Low-context submission");
    }

    if (/(within 5 minutes|act now|last chance)/i.test(inputText)) {
      score -= 12;
      flags.push("Unrealistic urgency pattern");
    }

    if (metadata.kind === "wallet-check" && !detectWalletLike(inputText)) {
      score -= 16;
      flags.push("Wallet check submitted without a wallet-like identifier");
    }

    if (/invoice|settlement|beneficiary|approved|registry/i.test(inputText)) {
      score += 6;
      flags.push("Operational language matches legitimate workflow");
    }

    if (/suspended|claim now|seed phrase|secret key|urgent/i.test(inputText)) {
      score -= 16;
      flags.push("Language pattern conflicts with authentic operational behavior");
    }

    if (recentInputs.length > 0 && profile?.recentEvents?.[0]?.decision === "SUSPICIOUS") {
      score -= 6;
      flags.push("Recent suspicious behavior weakens authenticity confidence");
    }

    return {
      validationScore: clamp(score, 0, 100),
      flags: flags.length ? flags : ["Payload structure appears authentic"],
    };
  };

  return runStructuredAgent({
    name: "Validation Agent",
    systemPrompt:
      "You are the Validation Agent. Validate authenticity, detect duplicates, unrealistic behavioral patterns, and cross-check with prior trust context.",
    schemaHint: '{"validationScore":0,"flags":["string"]}',
    input: { userId, inputText, metadata, fraudScore, profile },
    fallback,
  });
}

export async function runTrustAgent({
  userId,
  inputText,
  fraudScore,
  validationScore,
  profile,
}) {
  const fallback = () => {
    const baseline = profile?.trustScore ?? 63;
    const historyBonus = Math.min(8, Math.floor((profile?.historyCount || 0) / 3));
    const fraudPenalty = Math.round(fraudScore * 0.46);
    const validationLift = Math.round(validationScore * 0.24);
    const suspiciousHistoryPenalty =
      profile?.recentEvents?.filter((event) => event.decision === "SUSPICIOUS").length || 0;
    const candidate = clamp(
      Math.round(
        22 +
          baseline * 0.4 +
          validationLift +
          historyBonus -
          fraudPenalty -
          suspiciousHistoryPenalty * 4
      ),
      0,
      100
    );

    return {
      trustScore: candidate,
      delta: candidate - baseline,
      narrative:
        candidate >= baseline
          ? "Trust strengthened after coordinated analysis"
          : "Trust reduced due to fraud and validation signals",
      inputsUsed: {
        priorTrust: baseline,
        historyCount: profile?.historyCount || 0,
        fraudScore,
        validationScore,
        preview: inputText.slice(0, 80),
      },
    };
  };

  return runStructuredAgent({
    name: "Trust Agent",
    systemPrompt:
      "You are the Trust Agent. Calculate dynamic trust using prior history, fraud analysis, validation analysis, and behavioral context.",
    schemaHint:
      '{"trustScore":0,"delta":0,"narrative":"string","inputsUsed":{"priorTrust":0}}',
    input: { userId, inputText, fraudScore, validationScore, profile },
    fallback,
  });
}

export async function runCoordinatorAgent({
  userId,
  inputText,
  fraud,
  validation,
  trust,
  profile,
}) {
  const fallback = () => {
    const suspicionIndex =
      fraud.fraudScore * 0.58 +
      (100 - validation.validationScore) * 0.26 +
      (100 - trust.trustScore) * 0.16;

    const decision =
      fraud.fraudScore >= 70 || suspicionIndex >= 50 ? "SUSPICIOUS" : "SAFE";
    const confidence = clamp(
      Math.round(
        decision === "SUSPICIOUS"
          ? 58 + fraud.fraudScore * 0.33
          : 56 + validation.validationScore * 0.24
      ),
      1,
      99
    );

    return {
      decision,
      confidence,
      summary:
        decision === "SAFE"
          ? "Signals align with authentic behavior and acceptable risk."
          : "Coordinated agent signals indicate elevated trust risk.",
      routing: {
        userId,
        riskBand:
          suspicionIndex >= 70 ? "critical" : suspicionIndex >= 46 ? "elevated" : "normal",
        previousTier: profile?.trustTier || "emerging",
        payloadPreview: inputText.slice(0, 72),
      },
    };
  };

  return runStructuredAgent({
    name: "Coordinator Agent",
    systemPrompt:
      "You are the Coordinator Agent. Combine fraud, validation, and trust outputs into a final trust decision with confidence. Think like infrastructure for trust orchestration.",
    schemaHint:
      '{"decision":"SAFE","confidence":0,"summary":"string","routing":{"riskBand":"normal"}}',
    input: { userId, inputText, fraud, validation, trust, profile },
    fallback,
  });
}
