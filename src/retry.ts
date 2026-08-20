/**
 * Options for configuring retry behavior
 */
export interface RetryOptions {
  /**
   * Maximum number of retry attempts
   * @default 3
   */
  maxAttempts?: number;

  /**
   * Initial delay in milliseconds before the first retry
   * @default 1000
   */
  initialDelay?: number;

  /**
   * Multiplier for exponential backoff
   * @default 2
   */
  backoffMultiplier?: number;

  /**
   * Maximum delay in milliseconds between retries
   * @default 30000
   */
  maxDelay?: number;

  /**
   * Optional callback invoked on each retry attempt
   */
  onRetry?: (error: Error, attempt: number) => void;
}

/**
 * Result of a retry operation
 */
export interface RetryResult<T> {
  /**
   * Whether the operation succeeded
   */
  success: boolean;

  /**
   * The result value if successful
   */
  value?: T;

  /**
   * The error if all attempts failed
   */
  error?: Error;

  /**
   * Number of attempts made
   */
  attempts: number;
}

/**
 * Executes an async function with exponential backoff retry logic
 * 
 * @param fn - The async function to execute
 * @param options - Retry configuration options
 * @returns A promise that resolves to the RetryResult
 * 
 * @example
 * ```typescript
 * const result = await retry(
 *   async () => fetchData(),
 *   { maxAttempts: 5, initialDelay: 500 }
 * );
 * 
 * if (result.success) {
 *   console.log('Data:', result.value);
 * } else {
 *   console.error('Failed after', result.attempts, 'attempts:', result.error);
 * }
 * ```
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<RetryResult<T>> {
  const {
    maxAttempts = 3,
    initialDelay = 1000,
    backoffMultiplier = 2,
    maxDelay = 30000,
    onRetry,
  } = options;

  let lastError: Error;
  let attempt = 0;

  while (attempt < maxAttempts) {
    attempt++;

    try {
      const value = await fn();
      return {
        success: true,
        value,
        attempts: attempt,
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt < maxAttempts) {
        // Calculate delay with exponential backoff
        const delay = Math.min(
          initialDelay * Math.pow(backoffMultiplier, attempt - 1),
          maxDelay
        );

        // Call onRetry callback if provided
        if (onRetry) {
          onRetry(lastError, attempt);
        }

        // Wait before retrying
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  return {
    success: false,
    error: lastError!,
    attempts: attempt,
  };
}

/**
 * Executes an async function with retry logic, throwing an error if all attempts fail
 * 
 * @param fn - The async function to execute
 * @param options - Retry configuration options
 * @returns A promise that resolves to the function result
 * @throws The last error if all retry attempts fail
 * 
 * @example
 * ```typescript
 * try {
 *   const data = await retryOrThrow(
 *     async () => fetchData(),
 *     { maxAttempts: 5 }
 *   );
 *   console.log('Data:', data);
 * } catch (error) {
 *   console.error('All retries failed:', error);
 * }
 * ```
 */
export async function retryOrThrow<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const result = await retry(fn, options);

  if (result.success) {
    return result.value!;
  }

  throw result.error;
}
