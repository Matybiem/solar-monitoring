/**
 * Reduces a chronologically sorted series to at most `maxPoints` items while
 * preserving the first and last points plus the minimum and maximum values of
 * each metric inside every bucket (preventing peak clipping on fast solar signals).
 */
export function downsampleMinMax<T>(
  data: readonly T[],
  maxPoints: number,
  extractors: ReadonlyArray<(item: T) => number>
): T[] {
  if (maxPoints < 2 || extractors.length === 0 || data.length <= maxPoints) {
    return data as T[];
  }

  const total = data.length;
  const innerLength = total - 2;
  const pointsPerBucket = extractors.length * 2;
  const bucketCount = Math.max(1, Math.floor((maxPoints - 2) / pointsPerBucket));
  const bucketSize = innerLength / bucketCount;

  const selectedIndices = new Set<number>();
  selectedIndices.add(0);
  selectedIndices.add(total - 1);

  for (let b = 0; b < bucketCount; b++) {
    const startIdx = 1 + Math.floor(b * bucketSize);
    const endIdx =
      b === bucketCount - 1
        ? total - 1
        : Math.min(total - 1, 1 + Math.floor((b + 1) * bucketSize));

    if (startIdx >= endIdx) continue;

    for (const extract of extractors) {
      let minIdx = -1;
      let maxIdx = -1;
      let minVal = Infinity;
      let maxVal = -Infinity;

      for (let i = startIdx; i < endIdx; i++) {
        const item = data[i];
        if (!item) continue;
        const val = extract(item);
        if (!Number.isFinite(val)) continue;
        if (val < minVal) {
          minVal = val;
          minIdx = i;
        }
        if (val > maxVal) {
          maxVal = val;
          maxIdx = i;
        }
      }

      if (minIdx !== -1) selectedIndices.add(minIdx);
      if (maxIdx !== -1) selectedIndices.add(maxIdx);
    }
  }

  const orderedIndices = Array.from(selectedIndices).sort((a, b) => a - b);
  const result: T[] = [];
  for (const idx of orderedIndices) {
    const item = data[idx];
    if (item !== undefined) {
      result.push(item);
    }
  }
  return result;
}
