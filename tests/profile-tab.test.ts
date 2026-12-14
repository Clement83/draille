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
  it('options is the 4th tab and /compte redirects to it (#2394)', () => {
    expect(parseProfileTab('options')).toBe('options');
    const src = readFileSync('src/app/(private)/compte/page.tsx', 'utf8');
    expect(src).toContain('/profil?onglet=options');
    expect(src).toContain('&supprimer=1');
  });
  it('/copains redirects to the friends tab', () => {
    expect(readFileSync('src/app/(private)/copains/page.tsx', 'utf8')).toContain("redirect('/profil?onglet=copains')");
  });
});
