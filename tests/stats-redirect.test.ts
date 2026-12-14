import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NAV_ITEMS } from '@/components/app-nav';

// "My stats" in the app navigation: /stats redirects to the signed-in user's own profile page.
const state = vi.hoisted(() => ({ userId: 'me' }));
vi.mock('@/lib/current-user', () => ({ requireUser: async () => ({ id: state.userId }) }));
vi.mock('next/navigation', () => ({
  redirect: (url: string) => { throw new Error(`REDIRECT:${url}`); },
  usePathname: () => '/',
}));

describe('/stats', () => {
  beforeEach(() => { state.userId = 'me'; });

  it('redirects to my own /u/<id> page', async () => {
    const { default: Page } = await import('@/app/(private)/stats/page');
    await expect(Page()).rejects.toThrow('REDIRECT:/u/me');
  });

  it('is the third nav entry, below Outings, and needs an account', () => {
    expect(NAV_ITEMS.map((i) => i.href)).toEqual(['/', '/sorties', '/stats']);
    expect(NAV_ITEMS.find((i) => i.href === '/stats')?.private).toBe(true);
    expect(NAV_ITEMS.filter((i) => !i.private).map((i) => i.href)).toEqual(['/', '/sorties']);
  });
});
