type SecretRule =
  | "private-key"
  | "aws-access-key"
  | "github-token"
  | "google-api-key"
  | "stripe-key"
  | "slack-token"
  | "npm-token"
  | "env-secret"
  | "quoted-secret";

interface Rule {
  readonly rule: SecretRule;
  readonly pattern: RegExp;
}

const RULES: readonly Rule[] = [
  {
    rule: "private-key",
    pattern: /-----BEGIN(?: [A-Z0-9]+)* PRIVATE KEY-----/,
  },
  {
    rule: "aws-access-key",
    pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
  },
  {
    rule: "github-token",
    pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})\b/,
  },
  {
    rule: "google-api-key",
    pattern: /\bAIza[0-9A-Za-z_-]{35}\b/,
  },
  {
    rule: "stripe-key",
    pattern: /\b(?:sk|rk)_(?:live|test)_[0-9A-Za-z]{16,}\b/,
  },
  {
    rule: "slack-token",
    pattern: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/,
  },
  {
    rule: "npm-token",
    pattern: /\bnpm_[A-Za-z0-9]{36}\b/,
  },
  {
    rule: "env-secret",
    pattern:
      /^[A-Z0-9_]*(?:API[_-]?KEY|SECRET|TOKEN|PASSWORD)[A-Z0-9_]*\s*=\s*["']?[A-Za-z0-9_\-+/=]{16,}["']?\s*$/m,
  },
  {
    rule: "quoted-secret",
    pattern:
      /(?:api[_-]?key|secret|password|passwd|access[_-]?token|auth[_-]?token|client[_-]?secret|private[_-]?key)\s*[:=]\s*["'][A-Za-z0-9_\-+/=]{16,}["']/i,
  },
];

export interface SecretFinding {
  readonly rule: SecretRule;
}

export function findSecrets(content: string): SecretFinding[] {
  const findings: SecretFinding[] = [];
  for (const rule of RULES) {
    if (rule.pattern.test(content)) {
      findings.push({ rule: rule.rule });
    }
  }
  return findings;
}
