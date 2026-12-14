import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getDb } from '@/db';
import { AppNav } from '@/components/app-nav';
import { PageHeader } from '@/components/page-header';
import { ProfileTabs } from '@/components/profile-tabs';
import { ProfileEditor } from '@/components/profile-editor';
import { AccountOptions } from '@/components/account/account-options';
import { AppDevices } from '@/components/app-devices';
import { FriendsScreen } from '@/components/friends/friends-screen';
import { requireUser } from '@/lib/current-user';
import { listFriends } from '@/lib/friends';
import { listContacts } from '@/lib/outings';
import type { BookEntry } from '@/components/outings/contact-book';
import { getProfile } from '@/lib/user-profile';
import { parseProfileTab } from '@/lib/profile-tab';
import { getDefaultOutingVisibility, getDefaultTrackVisibility, getCharte } from '@/lib/user-profile';
import { config } from '@/lib/config';
import { isAdmin } from '@/lib/admin';
import { duplicatesOf } from '@/lib/federation/duplicates';
import { upcomingOwnedOutings } from '@/lib/federation/cleanup';
import { federationEnabled, fedAddress } from '@/lib/federation/config';
import { getHandle } from '@/lib/federation/handle';
import { listBlockedActors } from '@/lib/federation/moderation';

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('pages'))('myProfile'), robots: { index: false, follow: false } };
}

// My profile (#2366): Profile, Friends, Apps and Options tabs, selected by `?onglet=`.
export default async function Page({ searchParams }: { searchParams: Promise<{ onglet?: string | string[]; supprimer?: string }> }) {
  const sp = await searchParams;
  const tab = parseProfileTab(sp.onglet);
  const user = await requireUser();
  const t = await getTranslations('myProfile');
  const { db } = getDb();
  const { handle, canChange } = getHandle(db, user.id);
  const fedOn = federationEnabled();

  let body: React.ReactNode;
  if (tab === 'copains') {
    const entry = (c: ReturnType<typeof listContacts>[number]): BookEntry => ({
      id: c.id, name: c.name, note: c.note, outings: c.outings, lastOutingAt: c.lastOutingAt?.toISOString() ?? null, userId: c.userId, remoteActorId: c.remoteActorId,
    });
    body = <FriendsScreen {...listFriends(db, user.id)} book={listContacts(db, user.id).map(entry)} bookArchived={listContacts(db, user.id, { archived: true }).map(entry)} blocked={listBlockedActors(db, user.id)} federation={fedOn} myAddress={fedOn && handle ? fedAddress(handle) : null} />;
  } else if (tab === 'apps') {
    body = <AppDevices />;
  } else if (tab === 'options') {
    body = (
      <AccountOptions
        charte={getCharte(db, user.id)}
        outingVisibility={getDefaultOutingVisibility(db, user.id)}
        drawnTrackVisibility={getDefaultTrackVisibility(db, user.id, 'drawn')}
        importedTrackVisibility={getDefaultTrackVisibility(db, user.id, 'imported')}
        isAdmin={isAdmin(user)}
        sourceUrl={config.sourceUrl}
        duplicates={duplicatesOf(db, user.id)}
        upcoming={upcomingOwnedOutings(db, user.id)}
        deleteOpen={sp.supprimer === '1'}
      />
    );
  } else {
    const p = getProfile(db, user.id, user.id);
    const fed = handle && fedOn ? { handle, address: fedAddress(handle), canChange } : null;
    body = (
      <div className="flex flex-col gap-4">
        {p && <ProfileEditor name={p.name} visibility={p.visibility} fed={fed} />}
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
