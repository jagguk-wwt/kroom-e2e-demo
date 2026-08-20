import { retry, retryOrThrow, RetryOptions } from '../src/retry';

describe('retry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('success scenarios', () => {
    it('should return success on first attempt', async () => {
      const fn = jest.fn().mockResolvedValue('success');

      const result = await retry(fn);

      expect(result.success).toBe(true);
      expect(result.value).toBe('success');
      expect(result.attempts).toBe(1);
      expect(result.error).toBeUndefined();
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should return success after retries', async () => {
      const fn = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail 1'))
        .mockRejectedValueOnce(new Error('fail 2'))
        .mockResolvedValue('success');

      const result = await retry(fn, { initialDelay: 10 });

      expect(result.success).toBe(true);
      expect(result.value).toBe('success');
      expect(result.attempts).toBe(3);
      expect(result.error).toBeUndefined();
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should work with different return types', async () => {
      const objFn = jest.fn().mockResolvedValue({ data: 'test' });
      const numFn = jest.fn().mockResolvedValue(42);
      const arrFn = jest.fn().mockResolvedValue([1, 2, 3]);

      const objResult = await retry(objFn);
      const numResult = await retry(numFn);
      const arrResult = await retry(arrFn);

      expect(objResult.value).toEqual({ data: 'test' });
      expect(numResult.value).toBe(42);
      expect(arrResult.value).toEqual([1, 2, 3]);
    });
  });

  describe('failure scenarios', () => {
    it('should return failure after max attempts', async () => {
      const error = new Error('persistent failure');
      const fn = jest.fn().mockRejectedValue(error);

      const result = await retry(fn, { maxAttempts: 3, initialDelay: 10 });

      expect(result.success).toBe(false);
      expect(result.value).toBeUndefined();
      expect(result.error).toBe(error);
      expect(result.attempts).toBe(3);
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should handle non-Error rejections', async () => {
      const fn = jest.fn().mockRejectedValue('string error');

      const result = await retry(fn, { maxAttempts: 2, initialDelay: 10 });

      expect(result.success).toBe(false);
      expect(result.error).toBeInstanceOf(Error);
      expect(result.error?.message).toBe('string error');
    });

    it('should respect maxAttempts option', async () => {
      const fn = jest.fn().mockRejectedValue(new Error('fail'));

      await retry(fn, { maxAttempts: 5, initialDelay: 10 });

      expect(fn).toHaveBeenCalledTimes(5);
    });
  });

  describe('exponential backoff', () => {
    it('should apply exponential backoff between retries', async () => {
      const fn = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail 1'))
        .mockRejectedValueOnce(new Error('fail 2'))
        .mockResolvedValue('success');

      const startTime = Date.now();
      await retry(fn, {
        initialDelay: 100,
        backoffMultiplier: 2,
        maxAttempts: 3,
      });
      const duration = Date.now() - startTime;

      // First retry: 100ms, second retry: 200ms = ~300ms total
      expect(duration).toBeGreaterThanOrEqual(290);
      expect(duration).toBeLessThan(500);
    });

    it('should respect maxDelay cap', async () => {
      const fn = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail 1'))
        .mockRejectedValueOnce(new Error('fail 2'))
        .mockResolvedValue('success');

      const startTime = Date.now();
      await retry(fn, {
        initialDelay: 1000,
        backoffMultiplier: 10,
        maxDelay: 50,
        maxAttempts: 3,
      });
      const duration = Date.now() - startTime;

      // Both retries should be capped at 50ms = ~100ms total
      expect(duration).toBeGreaterThanOrEqual(90);
      expect(duration).toBeLessThan(200);
    });

    it('should use custom backoff multiplier', async () => {
      const fn = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail 1'))
        .mockRejectedValueOnce(new Error('fail 2'))
        .mockResolvedValue('success');

      const startTime = Date.now();
      await retry(fn, {
        initialDelay: 50,
        backoffMultiplier: 3,
        maxAttempts: 3,
      });
      const duration = Date.now() - startTime;

      // First retry: 50ms, second retry: 150ms = ~200ms total
      expect(duration).toBeGreaterThanOrEqual(190);
      expect(duration).toBeLessThan(350);
    });
  });

  describe('onRetry callback', () => {
    it('should call onRetry callback on each retry', async () => {
      const onRetry = jest.fn();
      const error1 = new Error('fail 1');
      const error2 = new Error('fail 2');
      const fn = jest
        .fn()
        .mockRejectedValueOnce(error1)
        .mockRejectedValueOnce(error2)
        .mockResolvedValue('success');

      await retry(fn, { onRetry, initialDelay: 10 });

      expect(onRetry).toHaveBeenCalledTimes(2);
      expect(onRetry).toHaveBeenNthCalledWith(1, error1, 1);
      expect(onRetry).toHaveBeenNthCalledWith(2, error2, 2);
    });

    it('should not call onRetry on first attempt', async () => {
      const onRetry = jest.fn();
      const fn = jest.fn().mockResolvedValue('success');

      await retry(fn, { onRetry });

      expect(onRetry).not.toHaveBeenCalled();
    });

    it('should not call onRetry after final failure', async () => {
      const onRetry = jest.fn();
      const fn = jest.fn().mockRejectedValue(new Error('fail'));

      await retry(fn, { onRetry, maxAttempts: 3, initialDelay: 10 });

      // Called after attempt 1 and 2, but not after attempt 3 (final)
      expect(onRetry).toHaveBeenCalledTimes(2);
    });
  });

  describe('default options', () => {
    it('should use default maxAttempts of 3', async () => {
      const fn = jest.fn().mockRejectedValue(new Error('fail'));

      await retry(fn, { initialDelay: 10 });

      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should use default initialDelay of 1000ms', async () => {
      const fn = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail'))
        .mockResolvedValue('success');

      const startTime = Date.now();
      await retry(fn, { maxAttempts: 2 });
      const duration = Date.now() - startTime;

      expect(duration).toBeGreaterThanOrEqual(990);
      expect(duration).toBeLessThan(1200);
    });
  });
});

describe('retryOrThrow', () => {
  it('should return value on success', async () => {
    const fn = jest.fn().mockResolvedValue('success');

    const result = await retryOrThrow(fn);

    expect(result).toBe('success');
  });

  it('should return value after retries', async () => {
    const fn = jest
      .fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValue('success');

    const result = await retryOrThrow(fn, { initialDelay: 10 });

    expect(result).toBe('success');
  });

  it('should throw error after all attempts fail', async () => {
    const error = new Error('persistent failure');
    const fn = jest.fn().mockRejectedValue(error);

    await expect(
      retryOrThrow(fn, { maxAttempts: 3, initialDelay: 10 })
    ).rejects.toThrow('persistent failure');
  });

  it('should throw the last error', async () => {
    const fn = jest
      .fn()
      .mockRejectedValueOnce(new Error('error 1'))
      .mockRejectedValueOnce(new Error('error 2'))
      .mockRejectedValue(new Error('error 3'));

    await expect(
      retryOrThrow(fn, { maxAttempts: 3, initialDelay: 10 })
    ).rejects.toThrow('error 3');
  });

  it('should work with onRetry callback', async () => {
    const onRetry = jest.fn();
    const fn = jest
      .fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValue('success');

    await retryOrThrow(fn, { onRetry, initialDelay: 10 });

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
