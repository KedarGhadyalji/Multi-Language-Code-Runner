import { MAX_PROVIDER_RESPONSE_BYTES } from "../config";
import { ProviderError } from "./types";

// Reads a JSON reply, giving up as soon as it grows past the limit instead of loading it all.
export async function readJson<T>(res: Response): Promise<T> {
  const reader = res.body?.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > MAX_PROVIDER_RESPONSE_BYTES) {
      await reader.cancel();
      throw new ProviderError("too_large", "Provider reply exceeded the size limit");
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode()) as T;
}
