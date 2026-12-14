'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Ban, Check, UserPlus, Users, ExternalLink, Link2, Send, UserMinus, X } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useErrorText } from '@/lib/use-error-text';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { AddFriendSheet } from './add-friend-sheet';
import { EmptyState } from '@/components/ui/empty-state';
import { ContactBook, type BookEntry } from '@/components/outings/contact-book';
import { dedupeBook } from '@/lib/book-merge';
import { ShareCard } from '@/components/share/share-card';

type Entry = { id: string; userId: string | null; name: string; remote?: { actorId?: string; handle: string; domain: string; profileUrl: string } };
type Blocked = { id: string; handle: string; domain: string; displayName: string | null };
type Props = { friends: Entry[]; incoming: Entry[]; outgoing: Entry[]; book?: BookEntry[]; bookArchived?: BookEntry[]; blocked?: Blocked[]; federation?: boolean; myAddress?: string | null };

/** "My friends" (#1432): main action = request by email; single-use link second. */
export function FriendsScreen({ friends, incoming, outgoing, book = [], bookArchived = [], blocked = [], federation = false, myAddress = null }: Props) {
  const t = useTranslations('friends');
  const tm = useTranslations('moderation');
  const tp = useTranslations('userProfile');
  const tc = useTranslations('common');
  const tcard = useTranslations('share.card');
  const [toRemove, setToRemove] = useState<Entry | null>(null);
  const errText = useErrorText();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<string | null>(null);

  async function call(url: string, method: string, body?: unknown) {
    setBusy(true);
    try {
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(errText(data.error)); return null; }
      router.refresh();
      return data as Record<string, unknown>;
    } catch {
      toast.error(errText('network'));
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function createLink() {
    const data = await call('/api/friends/invite', 'POST');
    if (typeof data?.path !== 'string') return;
    const url = `${window.location.origin}${data.path}`;
    setLink(url);
    try {
      if (navigator.share) await navigator.share({ text: t('shareText'), url });
      else { await navigator.clipboard.writeText(url); toast.success(t('linkCopied')); }
    } catch { /* share cancelled: the link stays displayed */ }
  }

  const section = (title: string, list: Entry[], actions: (e: Entry) => React.ReactNode, listIsFriends = false, pending = false) =>
    list.length > 0 && (
      <section aria-label={title} className="flex flex-col gap-3">
        <h2 className="text-heading">{title} <span className="text-muted-foreground tabular-nums">· {list.length}</span></h2>
        <ul className="flex flex-col gap-3">
          {list.map((e) => (
            <li key={e.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                <p className="text-heading truncate">{e.name || t('unnamed')}</p>
                {pending && <span className="rounded-md bg-muted px-2 py-0.5 text-small text-muted-foreground">{t('pending')}</span>}
                {e.remote && <span className="text-small text-muted-foreground" title={t('remoteBadgeHint')}>{t('remoteBadge', { domain: e.remote.domain })}</span>}
              </div>
              {listIsFriends && e.userId && <Link href={`/u/${e.userId}`} className="flex min-h-touch items-center text-body font-semibold text-primary underline-offset-4 hover:underline active:opacity-70">{tp('seeProfile')}</Link>}
              {listIsFriends && e.remote && (
                <a href={e.remote.profileUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-touch items-center gap-1 text-body font-semibold text-primary underline-offset-4 hover:underline active:opacity-70">
                  {t('remoteProfile', { domain: e.remote.domain })} <ExternalLink aria-hidden className="size-4" />
                </a>
              )}
              <div className="flex gap-2">{actions(e)}</div>
            </li>
          ))}
        </ul>
      </section>
    );

  const remove = (e: Entry, label: string) => (
    <Button variant="ghost" className="flex-1" disabled={busy} onClick={() => setToRemove(e)}>
      <UserMinus aria-hidden /> {label}
    </Button>
  );

  const bookOnly = dedupeBook(book, friends);
  const bookFriends = friends.map(({ userId, name, remote }) => ({ userId, remoteActorId: remote?.actorId ?? null, name, domain: remote?.domain ?? null }));
  const addFriendAction = (
    <Button asChild size="lg">
      <a href="#invite-friend"><UserPlus aria-hidden /> {t('addFriendButton')}</a>
    </Button>
  );

  // Order (#2393): requests to answer, then my friends (the list the tab is for), then my pending
  // requests, then the rest (outing book, add-a-friend form, federated address).
  return (
    <div className="flex flex-col gap-6">
      {section(t('incoming'), incoming, (e) => (
        <>
          {e.remote?.actorId && (
            <Button variant="ghost" disabled={busy} onClick={() => call(`/api/federation/blocks/${e.remote!.actorId}`, 'POST')}><Ban aria-hidden /> {tm('block')}</Button>
          )}
          <Button variant="outline" className="flex-1" disabled={busy} onClick={() => call(`/api/friends/${e.id}`, 'PATCH', { action: 'decline' })}><X aria-hidden /> {t('decline')}</Button>
          <Button className="flex-1" disabled={busy} onClick={() => call(`/api/friends/${e.id}`, 'PATCH', { action: 'accept' })}><Check aria-hidden /> {t('accept')}</Button>
        </>
      ))}
      {friends.length > 0
        ? section(t('mine'), friends, (e) => remove(e, t('remove')), true)
        : <EmptyState icon={Users} title={t('emptyTitle')} action={addFriendAction} />}
      {section(t('outgoing'), outgoing, (e) => remove(e, t('cancel')), false, true)}
      <ContactBook embedded contacts={bookOnly} archived={bookArchived} friends={bookFriends} />
      <div id="invite-friend" className="flex scroll-mt-4 flex-col gap-6">
        <form
          className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
          onSubmit={async (ev) => {
            ev.preventDefault();
            if (await call('/api/friends', 'POST', { email })) { setEmail(''); toast.success(t('requestSent')); }
          }}
        >
          <Field label={t('emailLabel')} hint={t('emailHint')}>
            {(p) => <Input {...p} type="email" inputMode="email" autoComplete="off" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} required />}
          </Field>
          <Button type="submit" size="lg" disabled={busy || !email.trim()}><Send aria-hidden /> {t('ask')}</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={createLink}><Link2 aria-hidden /> {t('createLink')}</Button>
          {link && <p className="text-small break-all text-muted-foreground">{link}</p>}
        </form>
        {federation && myAddress && (
          <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="text-heading">{t('myAddressTitle')}</h2>
            <ShareCard url={`/ap/users/${myAddress.split('@')[0]}`} code={myAddress} codeLabel={tcard('codeAddress')} title={t('myAddressTitle')} hint={tcard('hintAddress')} />
          </section>
        )}
        {federation && <AddFriendSheet />}
      </div>
      {blocked.length > 0 && (
        <section aria-label={tm('blockedTitle')} className="flex flex-col gap-3">
          <h2 className="text-heading">{tm('blockedTitle')}</h2>
          <ul className="flex flex-col gap-3">
            {blocked.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
                <p className="text-body min-w-0 flex-1 break-words">{b.displayName || b.handle} · {b.domain}</p>
                <Button variant="outline" disabled={busy} onClick={() => call(`/api/federation/blocks/${b.id}`, 'DELETE')}>{tm('unblock')}</Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ConfirmDialog
        open={toRemove != null}
        onOpenChange={(o) => !o && setToRemove(null)}
        title={t('remove')}
        description={t('removeConfirm', { name: toRemove?.name || t('unnamed') })}
        confirmLabel={t('remove')}
        cancelLabel={tc('cancel')}
        onConfirm={() => { const e = toRemove; setToRemove(null); if (e) void call(`/api/friends/${e.id}`, 'DELETE'); }}
      />
    </div>
  );
}
