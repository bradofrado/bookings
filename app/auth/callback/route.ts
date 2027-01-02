import { describeError } from '@/lib/describe-error'
import { getSafePath } from '@/lib/safe-path'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { type NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const next = getSafePath(requestUrl.searchParams.get('next'))
  const failedUrl = new URL('/login?error=sign-in-failed', requestUrl.origin)

  if (!code) {
    return NextResponse.redirect(failedUrl)
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error('Sign-in code exchange failed:', describeError(error))
    return NextResponse.redirect(failedUrl)
  }

  // Redirect to the homepage or specified path after OAuth
  return NextResponse.redirect(new URL(next, requestUrl.origin))
}
