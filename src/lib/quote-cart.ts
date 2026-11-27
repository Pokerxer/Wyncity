type Line = { subProductId: string; sizeId?: string | null; quantity: number };
const identity = (line: Line) =>
  `${line.subProductId.toLowerCase()}:${line.sizeId?.toLowerCase() || ''}`;
// The REST service sorts and merges requested lines; order is not authoritative.
export function quoteMatchesCart(returned: Line[], requested: Line[]) {
  const expected = new Map<string, number>();
  for (const line of requested) {
    const key = identity(line);
    expected.set(key, (expected.get(key) || 0) + line.quantity);
  }
  if (returned.length !== expected.size) return false;
  for (const line of returned) {
    const key = identity(line);
    if (expected.get(key) !== line.quantity) return false;
    expected.delete(key);
  }
  return expected.size === 0;
}
