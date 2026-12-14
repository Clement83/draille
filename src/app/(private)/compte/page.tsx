import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// Options moved to the 4th tab of My profile (#2394); `/compte` stays valid (old links, post-merge delete offer #1978).
export default async function Page({ searchParams }: { searchParams: Promise<{ supprimer?: string }> }) {
  const sp = await searchParams;
  redirect(`/profil?onglet=options${sp.supprimer === '1' ? '&supprimer=1' : ''}`);
}
