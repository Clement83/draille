import { describe, expect, it } from 'vitest';
import { dedupeBook } from '@/lib/book-merge';

const c = (id: string, userId: string | null = null, remoteActorId: string | null = null) => ({ id, userId, remoteActorId });

describe('dedupeBook (#2392)', () => {
  it('drops contacts linked to a local or remote friend, keeps the rest in order', () => {
    const book = [c('a'), c('b', 'u1'), c('c', null, 'r1'), c('d', 'u9'), c('e')];
    const friends = [{ userId: 'u1' }, { userId: null, remote: { actorId: 'r1' } }];
    expect(dedupeBook(book, friends).map((x) => x.id)).toEqual(['a', 'd', 'e']);
  });
  it('keeps everything without friends', () => {
    expect(dedupeBook([c('a', 'u1')], [])).toHaveLength(1);
  });
});
