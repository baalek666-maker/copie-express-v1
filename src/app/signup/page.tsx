import { redirect } from 'next/navigation';

// /signup → /login?new=1 (l'inscription se fait dans LoginForm).
// Le forfait choisi et l'adresse déjà saisie suivent la redirection.
const PLANS = ['petit', 'monthly', 'yearly', 'expert'];

export default function SignupPage({
  searchParams,
}: {
  searchParams: { plan?: string | string[]; email?: string | string[] };
}) {
  const plan = typeof searchParams.plan === 'string' ? searchParams.plan : '';
  const email = typeof searchParams.email === 'string' ? searchParams.email : '';
  const query = new URLSearchParams({ new: '1' });
  if (PLANS.includes(plan)) query.set('plan', plan);
  if (email) query.set('email', email);
  redirect(`/login?${query.toString()}`);
}
