export const PROFILE_TABS = ['profil', 'copains', 'apps', 'options'] as const;
export type ProfileTab = (typeof PROFILE_TABS)[number];

/** `?onglet=` value → tab; anything unknown falls back to `profil` (#2366). */
export function parseProfileTab(v: string | string[] | undefined): ProfileTab {
  const s = Array.isArray(v) ? v[0] : v;
  return (PROFILE_TABS as readonly string[]).includes(s ?? '') ? (s as ProfileTab) : 'profil';
}
