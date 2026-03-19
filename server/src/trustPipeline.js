import {
  runCoordinatorAgent,
  runFraudAgent,
  runTrustAgent,
  runValidationAgent,
} from "./agents.js";

function tierFromScore(score) {
  if (score >= 80) return "verified";
  if (score >= 60) return "trusted";
  if (score >= 40) return "emerging";
  return "high-risk";
}

export async function runTrustPipeline({ userId, inputText, metadata, profile }) {
  const fraud = await runFraudAgent({ userId, inputText, metadata });
  const validation = await runValidationAgent({
    userId,
    inputText,
    metadata,
    fraudScore: fraud.output.fraudScore,
    profile,
  });
  const trust = await runTrustAgent({
    userId,
    inputText,
    fraudScore: fraud.output.fraudScore,
    validationScore: validation.output.validationScore,
    profile,
  });
  const coordinator = await runCoordinatorAgent({
    userId,
    inputText,
    fraud: fraud.output,
    validation: validation.output,
    trust: trust.output,
    profile,
  });

  const timestamp = new Date().toISOString();

  return {
    fraud: { ...fraud.output, mode: fraud.mode, error: fraud.error || null },
    validation: {
      ...validation.output,
      mode: validation.mode,
      error: validation.error || null,
    },
    trust: { ...trust.output, mode: trust.mode, error: trust.error || null },
    coordinator: {
      ...coordinator.output,
      mode: coordinator.mode,
      error: coordinator.error || null,
    },
    event: {
      userId,
      inputText,
      metadata,
      fraudScore: fraud.output.fraudScore,
      fraudReasons: fraud.output.reasons || [],
      validationScore: validation.output.validationScore,
      validationFlags: validation.output.flags || [],
      trustScore: trust.output.trustScore,
      trustDelta: trust.output.delta,
      trustNarrative: trust.output.narrative,
      decision: coordinator.output.decision,
      confidence: coordinator.output.confidence,
      coordinatorSummary: coordinator.output.summary,
      explainability: {
        fraud: fraud.output,
        validation: validation.output,
        trust: trust.output,
        coordinator: coordinator.output,
      },
      timestamp,
      trustTier: tierFromScore(trust.output.trustScore),
    },
  };
}
