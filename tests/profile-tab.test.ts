import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseProfileTab } from '../src/lib/profile-tab';

describe('My profile tabs (#2366)', () => {
  it('?onglet= selects the tab, default profil', () => {
    expect(parseProfileTab('apps')).toBe('apps');
    expect(parseProfileTab('copains')).toBe('copains');
    expect(parseProfileTab(['apps', 'x'])).toBe('apps');
    expect(parseProfileTab(undefined)).toBe('profil');
    expect(parseProfileTab('nope')).toBe('profil');
  });
  it('/copains redirects to the friends tab', () => {
    expect(readFileSync('src/app/(private)/copains/page.tsx', 'utf8')).toContain("redirect('/profil?onglet=copains')");
  });
});
