/**
 * Safely parse a fetch Response as JSON.
 * If Vercel or an upstream proxy returns plain text or HTML (e.g. 504 timeout),
 * throws a concise human-readable Error instead of `Unexpected token ... is not valid JSON`.
 */
export async function safeReadJson<T = Record<string, unknown>>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text.trim()) {
    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status} with an empty response.`);
    }
    return {} as T;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    if (res.status === 504) {
      throw new Error("The server request timed out (HTTP 504). Please try again.");
    }
    const snippet = text.replace(/\s+/g, " ").trim().slice(0, 140);
    throw new Error(`Server returned HTTP ${res.status}: ${snippet}`);
  }
}
