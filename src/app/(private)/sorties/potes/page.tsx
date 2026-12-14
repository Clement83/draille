import { redirect } from 'next/navigation';

// The outing book lives in the Friends tab of "My profile" (#2392).
export default function Page() {
  redirect('/profil?onglet=copains');
}
