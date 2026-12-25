// Errors can carry request details, so only a short first line is logged, with secrets removed.
const SECRET_NAMES = ["EXECUTION_SERVER_SECRET", "ONLINECOMPILER_API_KEY", "JDOODLE_CLIENT_SECRET", "CLERK_SECRET_KEY"];

export function safeLog(error: unknown): string {
  let text = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  for (const name of SECRET_NAMES) {
    const value = process.env[name];
    if (value) text = text.split(value).join("[removed]");
  }
  return text.split("\n")[0].slice(0, 200);
}
