import { describe, expect, it } from 'vitest';
import { validateEnv } from './env';

const DATABASE_URL = 'postgresql://app:app@localhost:54320/incident';

describe('validateEnv', () => {
  it('fills in defaults when only DATABASE_URL is set', () => {
    expect(validateEnv({ DATABASE_URL })).toEqual({
      NODE_ENV: 'development',
      PORT: 4000,
      LOG_LEVEL: 'info',
      DATABASE_URL,
      WEB_ORIGIN: 'http://localhost:5190',
      SENTRY_DSN: undefined,
    });
  });

  it('reads PORT from text', () => {
    expect(validateEnv({ DATABASE_URL, PORT: '4100' }).PORT).toBe(4100);
  });

  it('treats an empty SENTRY_DSN as not set', () => {
    expect(validateEnv({ DATABASE_URL, SENTRY_DSN: '' }).SENTRY_DSN).toBeUndefined();
  });

  it('fails at startup when DATABASE_URL is missing, naming the variable', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
  });

  it('rejects an unknown NODE_ENV or LOG_LEVEL and a bad PORT', () => {
    expect(() => validateEnv({ DATABASE_URL, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
    expect(() => validateEnv({ DATABASE_URL, LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/);
    expect(() => validateEnv({ DATABASE_URL, PORT: '-1' })).toThrow(/PORT/);
  });
});
