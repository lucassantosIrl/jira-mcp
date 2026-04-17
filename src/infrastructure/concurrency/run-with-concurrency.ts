/**
 * Runs async tasks in parallel while respecting a concurrency limit.
 * Works like a worker-pool: as soon as one slot is free, the next task starts.
 */
export async function runWithConcurrency<TItem, TResult>(
  items: TItem[],
  concurrency: number,
  fn: (item: TItem) => Promise<TResult>,
): Promise<TResult[]> {
  const results: TResult[] = new Array(items.length) as TResult[];
  const queue = items.map((item, index) => ({ item, index }));

  const worker = async (): Promise<void> => {
    while (queue.length > 0) {
      const next = queue.shift();
      if (!next) break;
      results[next.index] = await fn(next.item);
    }
  };

  const poolSize = Math.min(concurrency, items.length);
  await Promise.all(Array.from({ length: poolSize }, () => worker()));

  return results;
}
