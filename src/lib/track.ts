// Événements de conversion (Plausible). Sans effet si la mesure n'est pas chargée
// ou si l'utilisateur l'a refusée : le script ignore alors tout envoi.
export function track(name: string, props?: Record<string, string>) {
  if (typeof window === 'undefined') return;
  try {
    const w = window as any;
    if (typeof w.plausible !== 'function') {
      // File d'attente officielle : les événements partent quand le script est chargé.
      w.plausible = function () {
        (w.plausible.q = w.plausible.q || []).push(arguments);
      };
    }
    w.plausible(name, props && Object.keys(props).length ? { props } : undefined);
  } catch {
    // La mesure ne doit jamais gêner la navigation.
  }
}
