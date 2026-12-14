/** Outing-book rows that are not already shown as a friend (#2392). */
type BookLike = { userId: string | null; remoteActorId?: string | null };
type FriendLike = { userId: string | null; remote?: { actorId?: string } | null };

/**
 * A book contact linked to a friend (`userId` / `remoteActorId`) is the same person as
 * that friend: it is listed once, as a friend. Only accepted friends count; the order of
 * the book is kept.
 */
export function dedupeBook<B extends BookLike>(book: B[], friends: FriendLike[]): B[] {
  const users = new Set(friends.map((f) => f.userId).filter((v): v is string => !!v));
  const actors = new Set(friends.map((f) => f.remote?.actorId).filter((v): v is string => !!v));
  return book.filter((c) => !(c.userId && users.has(c.userId)) && !(c.remoteActorId && actors.has(c.remoteActorId)));
}
