const PRIVATE_BLOCK_PATTERN = /<private>[\s\S]*?<\/private>/gi;
const SECRET_PATTERNS = [
  /bearer\s+[a-z0-9\-_.=]+/i,
  /(?:api[_-]?key|token|password|secret)\s*[:=]\s*[^\s]+/i,
  /sk-[a-z0-9]{12,}/i,
  /sm_[a-z0-9]{12,}/i,
];

export function stripPrivateContent(input: string): string {
  return input.replace(PRIVATE_BLOCK_PATTERN, "[private]").trim();
}

export function isFullyPrivate(input: string): boolean {
  const stripped = stripPrivateContent(input);
  return stripped === "" || stripped === "[private]";
}

export function containsSecret(input: string): boolean {
  return SECRET_PATTERNS.some((pattern) => pattern.test(input));
}
