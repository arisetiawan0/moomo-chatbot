import "server-only";

/**
 * AI provider abstraction.
 * Fase 2.5: Xiaomi MiMo via env var MIIMO_API_KEY & MIIMO_API_URL.
 * Format request OpenAI-compatible (chat completions).
 */

export interface GenerateTextInput {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
}

export interface AIProvider {
  generateText(input: GenerateTextInput): Promise<string>;
  streamText(input: GenerateTextInput): Promise<ReadableStream<string>>;
  readonly name: string;
}

class MockProvider implements AIProvider {
  readonly name = "mock";

  async generateText(_input: GenerateTextInput): Promise<string> {
    return "";
  }

  async streamText(_input: GenerateTextInput): Promise<ReadableStream<string>> {
    return new ReadableStream({ start(c) { c.close(); } });
  }
}

const TIMEOUT_MS = 10000;
const STREAM_IDLE_TIMEOUT_MS = 5000;

async function fetchWithTimeout(
  url: string,
  options: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function extractText(json: unknown): string {
  if (!json || typeof json !== "object") return "";

  // OpenAI / MiMo compatible: choices[0].message.content
  const choices = (json as Record<string, unknown>).choices;
  if (Array.isArray(choices) && choices[0]) {
    const message = (choices[0] as Record<string, unknown>).message;
    if (message && typeof (message as Record<string, unknown>).content === "string") {
      return ((message as Record<string, unknown>).content as string).trim();
    }
  }

  // Anthropic compatible: content[0].text
  const content = (json as Record<string, unknown>).content;
  if (Array.isArray(content) && content[0]) {
    const text = (content[0] as Record<string, unknown>).text;
    if (typeof text === "string") return text.trim();
  }

  // Plain text response
  if (typeof (json as Record<string, unknown>).text === "string") {
    return ((json as Record<string, unknown>).text as string).trim();
  }

  return "";
}

/**
 * Parse a single SSE line from OpenAI-compatible streaming API.
 * Returns the text delta or null if not a data line.
 */
function parseSSELine(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed || !trimmed.startsWith("data:")) return null;
  const data = trimmed.slice(5).trim();
  if (data === "[DONE]") return null;
  try {
    const json = JSON.parse(data);
    const delta = json?.choices?.[0]?.delta?.content;
    if (typeof delta === "string") return delta;
  } catch {
    // skip malformed JSON
  }
  return null;
}

function isSSEDone(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith("data:") && trimmed.slice(5).trim() === "[DONE]";
}

async function readWithIdleTimeout(
  reader: ReadableStreamDefaultReader<Uint8Array>
): Promise<ReadableStreamReadResult<Uint8Array> | null> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      reader.read(),
      new Promise<null>((resolve) => {
        timeout = setTimeout(() => resolve(null), STREAM_IDLE_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

class MiMoProvider implements AIProvider {
  readonly name = "mimo";

  constructor(
    private apiKey: string,
    private endpoint: string,
    private model: string
  ) {}

  async generateText(input: GenerateTextInput): Promise<string> {
    const res = await fetchWithTimeout(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": this.apiKey,
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        max_completion_tokens: input.maxTokens ?? 500,
        temperature: input.temperature ?? 0.7,
        thinking: { type: "disabled" },
        messages: [
          { role: "system", content: input.systemPrompt },
          { role: "user", content: input.userPrompt },
        ],
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`MiMo API error: ${res.status}`);
    }

    const json = await res.json();
    const text = extractText(json);
    if (!text) {
      throw new Error("MiMo API returned empty content");
    }
    return text;
  }

  async streamText(input: GenerateTextInput): Promise<ReadableStream<string>> {
    const res = await fetchWithTimeout(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": this.apiKey,
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        max_completion_tokens: input.maxTokens ?? 500,
        temperature: input.temperature ?? 0.7,
        thinking: { type: "disabled" },
        stream: true,
        messages: [
          { role: "system", content: input.systemPrompt },
          { role: "user", content: input.userPrompt },
        ],
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`MiMo API stream error: ${res.status}`);
    }

    if (!res.body) {
      throw new Error("MiMo API returned no body");
    }

    // Parse SSE lines from the upstream response
    const upstream = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    return new ReadableStream<string>({
      async pull(controller) {
        try {
          const result = await readWithIdleTimeout(upstream);
          if (!result) {
            controller.close();
            void upstream.cancel();
            return;
          }

          const { done, value } = result;
          if (done) {
            // Flush any remaining buffer
            if (buffer.trim()) {
              const lines = buffer.split("\n");
              for (const line of lines) {
                const chunk = parseSSELine(line);
                if (chunk) controller.enqueue(chunk);
              }
            }
            controller.close();
            return;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          // Keep last partial line in buffer
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (isSSEDone(line)) {
              controller.close();
              void upstream.cancel();
              return;
            }
            const chunk = parseSSELine(line);
            if (chunk) controller.enqueue(chunk);
          }
        } catch (err) {
          controller.error(err);
        }
      },
      cancel() {
        upstream.cancel();
      },
    });
  }
}

let cached: AIProvider | null = null;

export function getAIProvider(): AIProvider {
  if (cached) return cached;

  const apiKey = process.env.MIIMO_API_KEY;
  const endpoint = process.env.MIIMO_API_URL;
  const model = process.env.MIIMO_MODEL || "mimo-v2.5-pro";

  if (apiKey && endpoint) {
    cached = new MiMoProvider(apiKey, endpoint, model);
  } else {
    cached = new MockProvider();
  }

  return cached;
}

export function isAIEnabled(): boolean {
  return Boolean(process.env.MIIMO_API_KEY && process.env.MIIMO_API_URL);
}
