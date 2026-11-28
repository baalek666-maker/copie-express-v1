'use client';

import { useEffect } from 'react';
import { track } from '@/lib/track';

// Suivi des clics : tout élément portant data-track="Nom de l'événement" envoie cet événement.
// Les attributs data-track-xxx="valeur" deviennent des propriétés (ex. data-track-forfait="yearly").
export function TrackClicks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.('[data-track]') as HTMLElement | null;
      if (!el) return;
      const name = el.dataset.track;
      if (!name) return;
      const props: Record<string, string> = {};
      for (const [key, value] of Object.entries(el.dataset)) {
        if (key !== 'track' && key.startsWith('track') && value) {
          const prop = key.slice(5);
          props[prop.charAt(0).toLowerCase() + prop.slice(1)] = value;
        }
      }
      track(name, props);
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);

  return null;
}
