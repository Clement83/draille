import Link from 'next/link';
import type { Metadata } from 'next';
import { Settings, UserRound } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { getDb } from '@/db';
import { AppNav } from '@/components/app-nav';
import { PageHeader } from '@/components/page-header';
import { ProfileTabs } from '@/components/profile-tabs';
import { ProfileEditor } from '@/components/profile-editor';
import { AppDevices } from '@/components/app-devices';
import { FriendsScreen } from '@/components/friends/friends-screen';
import { Button } from '@/components/ui/button';
import { requireUser } from '@/lib/current-user';
import { listFriends } from '@/lib/friends';
import { getProfile } from '@/lib/user-profile';
import { parseProfileTab } from '@/lib/profile-tab';
import { federationEnabled, fedAddress } from '@/lib/federation/config';
import { getHandle } from '@/lib/federation/handle';
import { listBlockedActors } from '@/lib/federation/moderation';

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('pages'))('myProfile'), robots: { index: false, follow: false } };
}

// My profile (#2366): Profile, Friends and Apps tabs, selected by `?onglet=`.
export default async function Page({ searchParams }: { searchParams: Promise<{ onglet?: string | string[] }> }) {
  const sp = await searchParams;
  const tab = parseProfileTab(sp.onglet);
  const user = await requireUser();
  const t = await getTranslations('myProfile');
  const { db } = getDb();
  const { handle, canChange } = getHandle(db, user.id);
  const fedOn = federationEnabled();

  let body: React.ReactNode;
  if (tab === 'copains') {
    body = <FriendsScreen {...listFriends(db, user.id)} blocked={listBlockedActors(db, user.id)} federation={fedOn} myAddress={fedOn && handle ? fedAddress(handle) : null} />;
  } else if (tab === 'apps') {
    body = <AppDevices />;
  } else {
    const p = getProfile(db, user.id, user.id);
    const fed = handle && fedOn ? { handle, address: fedAddress(handle), canChange } : null;
    body = (
      <div className="flex flex-col gap-4">
        {p && <ProfileEditor name={p.name} visibility={p.visibility} fed={fed} />}
        <div className="flex flex-col gap-1">
          <Button asChild variant="ghost" className="w-full justify-start">
            <Link href={`/u/${user.id}`}><UserRound aria-hidden /> {t('seeStats')}</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full justify-start">
            <Link href="/compte"><Settings aria-hidden /> {t('options')}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] lg:pt-16 pb-[calc(var(--spacing-nav)+2rem+env(safe-area-inset-bottom))] lg:pl-[calc(var(--spacing-rail)+1rem)]">
        <PageHeader title={t('title')} />
        <ProfileTabs current={tab} />
        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>{body}</div>
      </main>
      <AppNav />
    </>
  );
}
