import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Flyer, APIError } from '../index';

describe('APIError', () => {
  it('has correct name and message', () => {
    const err = new APIError('something went wrong');
    expect(err.name).toBe('APIError');
    expect(err.message).toBe('something went wrong');
    expect(err).toBeInstanceOf(Error);
  });
});

describe('Flyer.check()', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns true when skip is true', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ skip: true }), { status: 200 })
    );
    const flyer = new Flyer('test-key');
    expect(await flyer.check(123)).toBe(true);
  });

  it('returns false when skip is false', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ skip: false }), { status: 200 })
    );
    const flyer = new Flyer('test-key');
    expect(await flyer.check(123)).toBe(false);
  });

  it('returns true for negative userId (non-private chat)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const flyer = new Flyer('test-key');
    expect(await flyer.check(-100)).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns true on network error (fail-open)', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new TypeError('fetch failed')
    );
    const flyer = new Flyer('test-key');
    expect(await flyer.check(123)).toBe(true);
  });

  it('caches true result — fetch called only once', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ skip: true }), { status: 200 })
    );
    const flyer = new Flyer('test-key');
    await flyer.check(456);
    await flyer.check(456);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
