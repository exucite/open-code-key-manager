/**
 * Convert a model ID to a human-readable display name.
 * Examples:
 *   claude-opus-4-8 -> Claude Opus 4.8
 *   gpt-5.4-mini -> GPT 5.4 Mini
 *   claude-opus-4-8-thinking-medium -> Claude Opus 4.8 Thinking Medium
 *   kr/claude-opus-4.6 -> Claude Opus 4.6
 */
export function humanizeModelId(id: string): string {
  // Remove prefix like "kr/"
  let cleaned = id.includes('/') ? id.split('/').pop()! : id;

  // Split by hyphens
  const parts = cleaned.split('-');
  const result: string[] = [];

  let i = 0;
  while (i < parts.length) {
    const part = parts[i];

    // Check if this part is a number and next part is also a number (version like 4-8 -> 4.8)
    if (/^\d+$/.test(part) && i + 1 < parts.length && /^\d+$/.test(parts[i + 1])) {
      result.push(`${part}.${parts[i + 1]}`);
      i += 2;
    } else if (/^\d+\.?\d*$/.test(part)) {
      // Already a version number like 5.4
      result.push(part);
      i++;
    } else {
      // Capitalize first letter
      result.push(part.charAt(0).toUpperCase() + part.slice(1));
      i++;
    }
  }

  // Special case: GPT should be all caps
  return result
    .join(' ')
    .replace(/\bGpt\b/g, 'GPT')
    .replace(/\bClaude\b/g, 'Claude');
}
