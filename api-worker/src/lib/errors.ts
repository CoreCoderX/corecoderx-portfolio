/** Distinguishes "not configured" (fail closed, 503) from provider errors. */
export class ConfigError extends Error {}

/**
 * The provider may or may not have accepted the message (network throw,
 * timeout, garbled 2xx). Callers must never report success for these and
 * must not immediately abandon the idempotency record.
 */
export class AmbiguousDeliveryError extends Error {}
