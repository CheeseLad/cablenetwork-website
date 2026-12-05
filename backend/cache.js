const noopLogger = {
  debug() {},
  info() {},
  warn() {},
  error() {}
};

class InMemoryCache {
  constructor({ ttlMs = 60 * 1000, maxEntries = 500, cleanupIntervalMs = 60 * 1000, logger = noopLogger } = {}) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
    this.logger = logger || noopLogger;
    this.store = new Map();
    this.inFlight = new Map();

    if (cleanupIntervalMs > 0) {
      this._cleanupTimer = setInterval(() => this.pruneExpired(), cleanupIntervalMs);
      if (typeof this._cleanupTimer.unref === 'function') {
        this._cleanupTimer.unref();
      }
    }
  }

  pruneExpired(now = Date.now()) {
    for (const [key, entry] of this.store.entries()) {
      if (!entry.keepStale && now >= entry.expiresAt) {
        this.store.delete(key);
      }
    }
  }

  _evictIfNeeded(now) {
    if (this.store.size < this.maxEntries) {
      return;
    }

    this.pruneExpired(now);

    while (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      this.store.delete(oldestKey);
    }
  }

  /**
   * Returns a cached value if fresh, or coalesces concurrent requests for the
   * same key into a single in-flight fetch (single-flight pattern) to prevent
   * cache stampedes and race conditions.
   */
  getOrSet(key, fetcher, options = {}) {
    const ttlMs = options.ttlMs ?? this.ttlMs;
    const fallbackToStale = Boolean(options.fallbackToStale);
    const now = Date.now();

    const cached = this.store.get(key);
    if (cached && now < cached.expiresAt) {
      this.logger.debug('Cache hit', { key, ttlRemainingMs: cached.expiresAt - now });
      return Promise.resolve(cached.value);
    }

    const existingPromise = this.inFlight.get(key);
    if (existingPromise) {
      this.logger.debug('Cache request coalesced', { key });
      return existingPromise;
    }

    const fetchStartedAt = Date.now();
    this.logger.debug('Cache miss, fetching fresh data', { key });

    // Use Promise.resolve().then(...) so fetcher() and finally() never execute
    // synchronously before this.inFlight.set(key, fetchPromise) is registered.
    const fetchPromise = Promise.resolve()
      .then(() => fetcher())
      .then(
        (value) => {
          const completedAt = Date.now();

          if (!this.store.has(key)) {
            this._evictIfNeeded(completedAt);
          } else {
            this.store.delete(key);
          }

          this.store.set(key, {
            value,
            expiresAt: completedAt + ttlMs,
            keepStale: fallbackToStale
          });

          this.logger.debug('Cache populated', {
            key,
            durationMs: completedAt - fetchStartedAt,
            ttlMs
          });

          return value;
        },
        (err) => {
          if (fallbackToStale && cached) {
            this.logger.warn('Cache refresh failed; serving stale value', {
              key,
              staleAgeMs: Date.now() - cached.expiresAt,
              err
            });
            return cached.value;
          }
          throw err;
        }
      )
      .finally(() => {
        if (this.inFlight.get(key) === fetchPromise) {
          this.inFlight.delete(key);
        }
      });

    this.inFlight.set(key, fetchPromise);
    return fetchPromise;
  }

  clear() {
    this.store.clear();
    this.inFlight.clear();
  }

  destroy() {
    if (this._cleanupTimer) {
      clearInterval(this._cleanupTimer);
      this._cleanupTimer = null;
    }
    this.clear();
  }
}

module.exports = { InMemoryCache };
