const defaultModel = process.env.OPENAI_MODEL || "gpt-4.1-mini";

function safeJsonParse(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function runStructuredAgent({
  name,
  systemPrompt,
  input,
  schemaHint,
  fallback,
}) {
  if (!process.env.OPENAI_API_KEY) {
    return { mode: "fallback", output: fallback() };
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: defaultModel,
        input: [
          {
            role: "system",
            content: [
              {
                type: "input_text",
                text: `${systemPrompt}\nReturn JSON only.\nSchema: ${schemaHint}`,
              },
            ],
          },
          {
            role: "user",
            content: [{ type: "input_text", text: JSON.stringify(input) }],
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`${name} OpenAI request failed with ${response.status}`);
    }

    const data = await response.json();
    const raw = data.output_text || "";
    const parsed = safeJsonParse(raw, fallback());
    return { mode: "openai", output: parsed };
  } catch (error) {
    return {
      mode: "fallback",
      output: fallback(),
      error: error.message,
    };
  }
}
