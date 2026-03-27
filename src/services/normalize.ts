export function normalizeText(input: string): string {
  return input.trim().replace(/\s+/g, " ").toLowerCase();
}

export function summarizeContent(content: string, maxLength = 180): string {
  const oneLine = content.trim().replace(/\s+/g, " ");
  if (oneLine.length <= maxLength) return oneLine;
  return `${oneLine.slice(0, maxLength - 3)}...`;
}
