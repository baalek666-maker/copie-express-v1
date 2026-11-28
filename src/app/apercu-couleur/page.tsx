import type { Metadata } from 'next';
import HomePage from '../page';

// Aperçu : la landing avec un corail plus soutenu sur les boutons et le petit texte
// (contraste 4,5:1). Page non référencée, à comparer avec l'accueil avant adoption.
export const metadata: Metadata = {
  title: 'Aperçu couleur',
  robots: { index: false, follow: false },
  alternates: { canonical: '/' },
};

export default function ApercuCouleurPage() {
  return (
    <div className="apercu-corail">
      <HomePage />
      <aside
        aria-label="Aperçu"
        className="fixed bottom-3 left-3 z-40 rounded-full bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white shadow-lg"
      >
        Aperçu couleur · page non référencée
      </aside>
    </div>
  );
}
