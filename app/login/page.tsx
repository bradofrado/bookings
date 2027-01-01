import { LoginForm } from './login-form'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>
}) {
  // Show fixed text, never the text in the address, which anyone can write.
  const { error } = await searchParams

  return (
    <LoginForm
      initialError={error ? 'We could not sign you in. Please try again.' : null}
    />
  )
}
