import { describe, it, expect, vi } from 'vitest';
import { runWithConcurrency } from './run-with-concurrency.js';

describe('runWithConcurrency', () => {
  it('should process all items and return results in order', async () => {
    const items = [1, 2, 3, 4, 5];
    const results = await runWithConcurrency(items, 2, (n) => Promise.resolve(n * 2));
    expect(results).toEqual([2, 4, 6, 8, 10]);
  });

  it('should respect the concurrency limit', async () => {
    let concurrent = 0;
    let maxConcurrent = 0;
    const concurrencyLimit = 3;

    const items = Array.from({ length: 10 }, (_, i) => i);

    await runWithConcurrency(items, concurrencyLimit, async (_item) => {
      concurrent++;
      maxConcurrent = Math.max(maxConcurrent, concurrent);
      await new Promise((resolve) => setTimeout(resolve, 10));
      concurrent--;
    });

    expect(maxConcurrent).toBeLessThanOrEqual(concurrencyLimit);
  });

  it('should handle an empty array', async () => {
    const fn = vi.fn();
    const results = await runWithConcurrency([], 5, fn);
    expect(results).toEqual([]);
    expect(fn).not.toHaveBeenCalled();
  });

  it('should propagate errors from tasks', async () => {
    const items = [1, 2, 3];

    await expect(
      runWithConcurrency(items, 2, async (n) => {
        if (n === 2) throw new Error('Task failed');
        return n;
      }),
    ).rejects.toThrow('Task failed');
  });

  it('should work with a concurrency of 1 (sequential)', async () => {
    const order: number[] = [];
    const items = [1, 2, 3];

    await runWithConcurrency(items, 1, async (n) => {
      order.push(n);
    });

    expect(order).toEqual([1, 2, 3]);
  });
});
