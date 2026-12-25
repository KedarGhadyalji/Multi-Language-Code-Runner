export interface ProviderResult {
  /** Process exit code when the provider reports one; 0 otherwise. */
  exitCode: number;
  stdout: string;
  stderr: string;
}

export type ProviderErrorKind = "config" | "timeout" | "upstream" | "too_large";

/** Safe-to-surface failure: `message` is generic, `detail` is for server logs only. */
export class ProviderError extends Error {
  constructor(
    public kind: ProviderErrorKind,
    public detail: string,
  ) {
    super(kind);
  }
}

export interface RunInput {
  language: string;
  code: string;
  signal: AbortSignal;
}

export type Provider = (input: RunInput) => Promise<ProviderResult>;
