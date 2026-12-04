/**
 * NEXORA model failover coordinator.
 *
 * Wire createOmniRouteClient() and createFreeLLMFallback() into the NEXORA
 * backend. Fallback is attempted for network errors, timeouts, and 5xx only;
 * caller/configuration errors (4xx) are returned immediately.
 */
type ChatInput = {
  model: string;
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  temperature?: number;
  max_tokens?: number;
};

type ChatClient = { chat(input: ChatInput): Promise<unknown> };

export function createNexoraFailover(primary: ChatClient, fallback?: ChatClient) {
  return {
    async chat(input: ChatInput): Promise<{ provider: "omniroute" | "freellmapi"; response: unknown }> {
      try {
        return { provider: "omniroute", response: await primary.chat(input) };
      } catch (primaryError) {
        const status = typeof primaryError === "object" && primaryError !== null && "status" in primaryError
          ? Number((primaryError as { status?: unknown }).status)
          : undefined;

        if (!fallback || (status !== undefined && status >= 400 && status < 500)) {
          throw primaryError;
        }

        try {
          return { provider: "freellmapi", response: await fallback.chat(input) };
        } catch (fallbackError) {
          throw new AggregateError(
            [primaryError, fallbackError],
            "NEXORA primary and fallback AI providers both failed",
          );
        }
      }
    },
  };
}
