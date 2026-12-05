const crypto = require('crypto');

const LEVELS = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40
};

const SENSITIVE_KEY_PATTERN = /(key|token|secret|password|authorization|cookie)/i;

function serializeError(err) {
  if (!(err instanceof Error)) {
    return err;
  }

  const serialized = {
    name: err.name,
    message: err.message
  };

  if (err.code) serialized.code = err.code;
  if (err.statusCode) serialized.statusCode = err.statusCode;
  if (err.errno) serialized.errno = err.errno;
  if (err.sqlState) serialized.sqlState = err.sqlState;

  if (err.isAxiosError) {
    if (err.response) {
      serialized.upstreamStatus = err.response.status;
      serialized.upstreamStatusText = err.response.statusText;
      if (err.response.data !== undefined) {
        serialized.upstreamData =
          typeof err.response.data === 'string'
            ? err.response.data.slice(0, 500)
            : sanitizeMeta(err.response.data);
      }
    }
    if (err.config) {
      if (err.config.method) {
        serialized.upstreamMethod = String(err.config.method).toUpperCase();
      }
      if (err.config.url) {
        // Strip query string so embedded API keys (e.g. ?key=...) are never logged
        serialized.upstreamUrl = String(err.config.url).split('?')[0];
      }
    }
  }

  if (err.stack) {
    serialized.stack = err.stack;
  }

  return serialized;
}

function sanitizeMeta(value, seen = new WeakSet()) {
  if (value == null || typeof value !== 'object') {
    return value;
  }
  if (seen.has(value)) {
    return '[Circular]';
  }
  seen.add(value);

  if (value instanceof Error) {
    return serializeError(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeMeta(item, seen));
  }

  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = sanitizeMeta(v, seen);
    }
  }
  return out;
}

function formatPrettyValue(value) {
  if (value === null || value === undefined) return String(value);
  if (typeof value === 'string') {
    return /\s/.test(value) ? JSON.stringify(value) : value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return JSON.stringify(value);
}

function createLogger(options = {}) {
  const configuredLevel = String(options.level || process.env.LOG_LEVEL || 'info').toLowerCase();
  const minLevel = LEVELS[configuredLevel] ?? LEVELS.info;
  const format = String(options.format || process.env.LOG_FORMAT || 'pretty').toLowerCase();
  const baseMeta = options.baseMeta || {};

  function write(level, message, meta) {
    if ((LEVELS[level] ?? LEVELS.info) < minLevel) {
      return;
    }

    const timestamp = new Date().toISOString();
    const mergedMeta =
      meta !== undefined
        ? sanitizeMeta({ ...baseMeta, ...(meta instanceof Error ? { err: meta } : meta) })
        : Object.keys(baseMeta).length > 0
          ? sanitizeMeta(baseMeta)
          : undefined;

    let line;
    if (format === 'json') {
      line = JSON.stringify({
        timestamp,
        level: level.toUpperCase(),
        message,
        ...(mergedMeta || {})
      });
    } else {
      const levelTag = level.toUpperCase().padEnd(5, ' ');
      let metaSuffix = '';
      let stackOutput = '';

      if (mergedMeta && Object.keys(mergedMeta).length > 0) {
        const parts = [];
        for (const [k, v] of Object.entries(mergedMeta)) {
          if (k === 'err' && v && typeof v === 'object') {
            const { stack, ...errRest } = v;
            parts.push(`err=${JSON.stringify(errRest)}`);
            if (stack) {
              stackOutput = `\n${stack}`;
            }
          } else {
            parts.push(`${k}=${formatPrettyValue(v)}`);
          }
        }
        metaSuffix = ` ${parts.join(' ')}`;
      }

      line = `${timestamp} [${levelTag}] ${message}${metaSuffix}${stackOutput}`;
    }

    if (level === 'error') {
      console.error(line);
    } else if (level === 'warn') {
      console.warn(line);
    } else {
      console.log(line);
    }
  }

  return {
    level: configuredLevel,
    format,
    debug: (message, meta) => write('debug', message, meta),
    info: (message, meta) => write('info', message, meta),
    warn: (message, meta) => write('warn', message, meta),
    error: (message, meta) => write('error', message, meta),
    child: (childMeta) =>
      createLogger({
        level: configuredLevel,
        format,
        baseMeta: { ...baseMeta, ...childMeta }
      })
  };
}

function createRequestLogger(logger) {
  return (req, res, next) => {
    const startTime = process.hrtime.bigint();
    const incomingId = req.headers['x-request-id'];
    const requestId =
      typeof incomingId === 'string' && incomingId.trim()
        ? incomingId.trim().slice(0, 64)
        : crypto.randomUUID().slice(0, 8);

    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startTime) / 1e6;
      const meta = {
        requestId,
        method: req.method,
        path: req.originalUrl || req.url,
        status: res.statusCode,
        durationMs: Number(durationMs.toFixed(1)),
        ip: req.ip || req.socket?.remoteAddress
      };

      if (res.statusCode >= 500) {
        logger.error('HTTP request failed', meta);
      } else if (res.statusCode >= 400) {
        logger.warn('HTTP request client error', meta);
      } else {
        logger.info('HTTP request completed', meta);
      }
    });

    res.on('close', () => {
      if (res.writableEnded) {
        return;
      }
      const durationMs = Number(process.hrtime.bigint() - startTime) / 1e6;
      logger.warn('HTTP request aborted before response completed', {
        requestId,
        method: req.method,
        path: req.originalUrl || req.url,
        durationMs: Number(durationMs.toFixed(1)),
        ip: req.ip || req.socket?.remoteAddress
      });
    });

    next();
  };
}

const logger = createLogger();

module.exports = {
  logger,
  createLogger,
  createRequestLogger,
  serializeError
};
