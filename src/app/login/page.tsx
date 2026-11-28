import type { Metadata } from 'next';
import LoginForm from './login-form';

// Le titre de l'onglet suit l'écran affiché : inscription (?new=1) ou connexion.
export function generateMetadata({ searchParams }: { searchParams: { new?: string } }): Metadata {
  const isNew = searchParams?.new === '1';
  return {
    title: isNew ? 'Créer mon compte' : 'Connexion',
    description: 'Connecte-toi à Copie Express ou crée ton compte : 5 copies offertes, sans carte bancaire.',
    alternates: { canonical: '/login' },
  };
}

// Force le rendu côté serveur pour éviter le pré-rendering statique
// (besoin des variables d'env Supabase côté client)
export const dynamic = 'force-dynamic';

export default function LoginPage() {
  return <LoginForm />;
}
