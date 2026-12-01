import { describe, expect, it, vi } from 'vitest';

const recordVisitorMock = vi.fn();

vi.mock('../services/api', () => ({
  recordVisitor: (...args: unknown[]) => recordVisitorMock(...args),
  recordPartyRedirect: vi.fn().mockResolvedValue(undefined),
  recordPartyView: vi.fn().mockResolvedValue(undefined),
}));

import { initializeAnalytics } from './analytics';

describe('initializeAnalytics', () => {
  it('deduplicates concurrent recordVisitor calls while in flight', async () => {
    let resolveVisit!: () => void;
    recordVisitorMock.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveVisit = resolve;
      }),
    );

    initializeAnalytics();
    initializeAnalytics();
    initializeAnalytics();

    expect(recordVisitorMock).toHaveBeenCalledTimes(1);

    resolveVisit();
    await Promise.resolve();
  });
});
