/**
 * NEXORA server-side AI gateway adapter.
 *
 * This module belongs in the NEXORA backend, not in browser code.
 * It targets an OpenAI-compatible OmniRoute deployment.
 */
export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type ChatRequest = {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
};

export type GatewayConfig = {
  baseUrl: string;
  apiKey: string;
  timeoutMs?: number;
};

export class GatewayError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "GatewayError";
  }
}

export function createOmniRouteClient(config: GatewayConfig) {
  if (!config.baseUrl || !config.apiKey) {
    throw new Error("NEXORA_OMNIROUTE_BASE_URL and NEXORA_OMNIROUTE_API_KEY are required");
  }

  const baseUrl = config.baseUrl.replace(/\/+$/, "");
  const timeoutMs = config.timeoutMs ?? 45_000;

  return {
    async chat(input: ChatRequest): Promise<unknown> {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(`${baseUrl}/v1/chat/completions`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${config.apiKey}`,
          },
          body: JSON.stringify(input),
          signal: controller.signal,
        });

        if (!response.ok) {
          const detail = (await response.text()).slice(0, 1000);
          throw new GatewayError(`OmniRoute returned HTTP ${response.status}: ${detail}`, response.status);
        }
        return await response.json();
      } catch (error) {
        if (error instanceof GatewayError) throw error;
        throw new GatewayError(error instanceof Error ? error.message : "OmniRoute request failed");
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}
