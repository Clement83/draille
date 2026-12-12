import { redirect } from 'next/navigation';

// Mes copains moved to the "Friends" tab of My profile (#2366): old links keep working.
export default function Page() {
  redirect('/profil?onglet=copains');
}
