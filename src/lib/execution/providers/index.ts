import { getProviderName } from "../config";
import { runJdoodle } from "./jdoodle";
import { runOnlineCompiler } from "./onlinecompiler";
import type { Provider } from "./types";

export function getProvider(): Provider {
  return getProviderName() === "onlinecompiler" ? runOnlineCompiler : runJdoodle;
}
export { ProviderError } from "./types";
