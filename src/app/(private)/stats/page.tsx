import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/current-user';

export const dynamic = 'force-dynamic';

// "My stats" entry of the app navigation: a stable URL that needs no user id on the client.
export default async function Page() {
  const me = await requireUser();
  redirect(`/u/${me.id}`);
}
