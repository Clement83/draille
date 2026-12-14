import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { PROFILE_TABS, type ProfileTab } from '@/lib/profile-tab';

/** Tab bar of "My profile" (#2366): plain links (`?onglet=`), shareable and reloadable; 4 equal columns, ≥ 48 px tall. */
export function ProfileTabs({ current }: { current: ProfileTab }) {
  const t = useTranslations('myProfile.tabs');
  return (
    <nav role="tablist" aria-label={t('label')} className="grid grid-cols-4 gap-1 rounded-2xl border border-border bg-muted p-1">
      {PROFILE_TABS.map((id) => (
        <Link
          key={id}
          id={`tab-${id}`}
          role="tab"
          aria-selected={id === current}
          aria-controls={`panel-${id}`}
          href={id === 'profil' ? '/profil' : `/profil?onglet=${id}`}
          replace
          className={cn(
            'flex min-h-12 min-w-0 items-center justify-center truncate rounded-xl px-2 text-body font-medium press',
            id === current ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {t(id)}
        </Link>
      ))}
    </nav>
  );
}
