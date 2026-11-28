'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { track } from '@/lib/track';
import { createBrowserSupabase } from '@/lib/supabase-browser';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { CheckCircle2, MailCheck } from 'lucide-react';

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetSent, setResetSent] = useState(false);
  // Mode recovery : lien de réinitialisation détecté dans l'URL (code ou hash)
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [newConfirm, setNewConfirm] = useState('');
  const [recoveryDone, setRecoveryDone] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  const isNew = searchParams.get('new') === '1';
  const plan = searchParams.get('plan');

  // Session déjà active → pas de formulaire de connexion : on va directement
  // au forfait demandé ou à l'app (évite le piège « re-login » d'un prof connecté).
  useEffect(() => {
    if (mode === 'reset') return;
    const supabase = createBrowserSupabase();
    let cancelled = false;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!cancelled && session) {
        router.push(plan ? `/app/billing?plan=${encodeURIComponent(plan)}` : '/app');
      }
    })();
    return () => { cancelled = true; };
  }, [mode, plan, router]);

  useEffect(() => {
    if (isNew) setMode('signup');
  }, [isNew]);

  // Adresse saisie sur la page d'accueil : on la reprend ici
  useEffect(() => {
    const prefill = searchParams.get('email');
    if (prefill) setEmail((current) => current || prefill);
  }, [searchParams]);

  // Détection du lien de réinitialisation (query ?code= ou hash type=recovery),
  // quel que soit l'endroit où le mail atterrit.
  useEffect(() => {
    const supabase = createBrowserSupabase();
    let cancelled = false;

    (async () => {
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code');
      const hash = url.hash || '';
      const isRecovery =
        hash.includes('type=recovery') || url.searchParams.get('type') === 'recovery';

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(window.location.href);
        if (!cancelled && !error) setRecoveryReady(true);
        return;
      }
      if (isRecovery) {
        const { data } = await supabase.auth.getSession();
        if (!cancelled && data.session) setRecoveryReady(true);
      }
    })();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryReady(true);
    });

    return () => { cancelled = true; subscription.unsubscribe(); };
  }, []);

  const handleNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== newConfirm) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Le mot de passe doit faire au moins 6 caractères.');
      return;
    }
    setLoading(true);
    const supabase = createBrowserSupabase();
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    setLoading(false);
    if (updateError) {
      setError('Le mot de passe n’a pas pu être modifié. Redemande un lien et réessaie.');
      return;
    }
    setRecoveryDone(true);
    setTimeout(() => {
      router.push('/app');
      router.refresh();
    }, 1500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createBrowserSupabase();

    if (mode === 'signup') {
      if (password !== confirmPassword) {
        setError('Les mots de passe ne correspondent pas.');
        setLoading(false);
        return;
      }
      if (password.length < 6) {
        setError('Le mot de passe doit faire au moins 6 caractères.');
        setLoading(false);
        return;
      }

      // Server-side signup with email_confirm: true (no confirmation email needed)
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const result = await res.json();

      if (!res.ok) {
        setError(result.error || 'Le compte n’a pas pu être créé. Réessaie.');
      } else if (result.session?.access_token) {
        // Set session directly from API response (instant login)
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: result.session.access_token,
          refresh_token: result.session.refresh_token,
        });
        track('Inscription', plan ? { forfait: plan } : undefined);
        if (sessionError) {
          setError('Compte créé. Connecte-toi avec tes identifiants.');
        } else {
          router.push(plan ? `/app/billing?plan=${plan}` : '/app');
          router.refresh();
        }
      } else if (result.needsManualLogin) {
        // Fallback: try to sign in client-side
        track('Inscription', plan ? { forfait: plan } : undefined);
        const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
        if (loginError) {
          setError('Compte créé. Connecte-toi avec tes identifiants.');
        } else {
          router.push(plan ? `/app/billing?plan=${plan}` : '/app');
          router.refresh();
        }
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError('Adresse e-mail ou mot de passe incorrect.');
      } else {
        router.push(plan ? `/app/billing?plan=${plan}` : '/app');
        router.refresh();
      }
    }

    setLoading(false);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/reset-password`,
    });

    if (error) {
      setError('L’e-mail n’a pas pu être envoyé. Vérifie l’adresse et réessaie dans quelques minutes.');
    } else {
      setResetSent(true);
    }
    setLoading(false);
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 bg-secondary/30 p-4">
      <Link href="/" className="flex items-center gap-2 font-bold text-lg">
        <img src="/favicon.svg" alt="" className="h-8 w-8" />
        Copie Express
      </Link>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <h1 className="text-2xl font-semibold leading-none tracking-tight">
            {recoveryReady
              ? 'Nouveau mot de passe'
              : mode === 'signup' ? 'Créer mon compte' : mode === 'reset' ? 'Réinitialiser le mot de passe' : 'Connexion'}
          </h1>
          <CardDescription>
            {mode === 'signup'
              ? '5 copies offertes, sans carte bancaire.'
              : mode === 'reset'
              ? 'On t\'envoie un lien par e-mail pour choisir un nouveau mot de passe.'
              : 'Connecte-toi avec ton adresse e-mail et ton mot de passe.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recoveryDone ? (
            <div className="space-y-4 text-center">
              <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-sm text-green-900">
                <p className="font-semibold mb-1 inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Mot de passe mis à jour</p>
                <p>Redirection vers ton espace…</p>
              </div>
            </div>
          ) : recoveryReady ? (
            <form onSubmit={handleNewPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">Nouveau mot de passe</Label>
                <Input
                  id="new-password"
                  type="password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  disabled={loading}
                  autoComplete="new-password"
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-confirm">Confirmer le nouveau mot de passe</Label>
                <Input
                  id="new-confirm"
                  type="password"
                  placeholder="••••••••"
                  value={newConfirm}
                  onChange={(e) => setNewConfirm(e.target.value)}
                  required
                  minLength={6}
                  disabled={loading}
                  autoComplete="new-password"
                />
  </div>
              {error && (
                <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Enregistrement…' : 'Définir mon nouveau mot de passe'}
              </Button>
            </form>
          ) : resetSent ? (
            <div className="space-y-4 text-center">
              <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-sm text-green-900">
                <p className="font-semibold mb-1 inline-flex items-center gap-1.5"><MailCheck className="h-4 w-4" aria-hidden="true" /> E-mail envoyé</p>
                <p>Clique sur le lien dans l'email pour réinitialiser ton mot de passe.</p>
              </div>
              <Button variant="outline" onClick={() => { setResetSent(false); setMode('login'); }}>
                Retour à la connexion
              </Button>
            </div>
          ) : mode === 'reset' ? (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email professionnel</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="prenom.nom@ac-academie.fr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="email"
                />
              </div>

              {error && (
                <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Envoi en cours...' : 'Envoyer le lien →'}
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-primary hover:underline font-medium"
                >
                  ← Retour à la connexion
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email professionnel</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="prenom.nom@ac-academie.fr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                />
                {mode === 'signup' && (
                  <p className="text-xs text-muted-foreground">Minimum 6 caractères.</p>
                )}
              </div>

              {mode === 'signup' && (
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirmer le mot de passe</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    disabled={loading}
                    autoComplete="new-password"
                  />
                </div>
              )}

              {error && (
                <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Chargement...' : mode === 'signup' ? 'Créer mon compte →' : 'Se connecter →'}
              </Button>

              {mode === 'login' && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setMode('reset')}
                    className="text-sm text-primary hover:underline"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
              )}

              <p className="text-center text-sm text-muted-foreground">
                {mode === 'signup' ? (
                  <>
                    Déjà un compte ?{' '}
                    <button
                      type="button"
                      onClick={() => setMode('login')}
                      className="text-primary hover:underline font-medium"
                    >
                      Se connecter
                    </button>
                  </>
                ) : (
                  <>
                    Pas encore de compte ?{' '}
                    <button
                      type="button"
                      onClick={() => setMode('signup')}
                      className="text-primary hover:underline font-medium"
                    >
                      Créer un compte (5 copies offertes)
                    </button>
                  </>
                )}
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}