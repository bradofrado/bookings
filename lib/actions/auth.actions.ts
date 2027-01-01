'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getSafePath } from '@/lib/safe-path';
import { getSiteUrl } from '@/lib/site-url';
import { createClient } from '@/lib/supabase/server';

// Sign up with email/password
export async function signup(formData: FormData) {
  const supabase = await createClient();

  const firstName = formData.get('firstName') as string;
  const lastName = formData.get('lastName') as string;
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        first_name: firstName,
        last_name: lastName,
        full_name: `${firstName} ${lastName}`,
      },
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }

  // Revalidate and redirect to home
  revalidatePath('/', 'layout');
  redirect('/');
}

// Sign in with email/password
export async function signin(formData: FormData) {
  const supabase = await createClient();

  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/', 'layout');
  redirect('/');
}

// Sign out
export async function signout() {
  const supabase = await createClient();

  await supabase.auth.signOut();

  revalidatePath('/', 'layout');
  redirect('/');
}

// Sign in with Google OAuth
export async function signInWithGoogle(redirectTo: string = '/') {
  const supabase = await createClient();

  const callbackUrl = new URL(`${getSiteUrl()}/auth/callback`);
  const next = getSafePath(redirectTo);
  // Supabase compares the whole address, query included, with its list of
  // allowed ones. Home is the default, so leave it out and match exactly.
  if (next !== '/') {
    callbackUrl.searchParams.set('next', next);
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: callbackUrl.toString(),
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }

  if (data.url) {
    redirect(data.url); // Redirect to Google OAuth page
  }
}

// Get current user (for server components)
export async function getCurrentUser() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}
