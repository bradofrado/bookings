import { hideErrorMessages, logRequestError } from '@/lib/request-errors';

export function register() {
  // While developing and building, the whole message is useful, and it is ours.
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PHASE !== 'phase-production-build'
  ) {
    hideErrorMessages();
  }
}

export const onRequestError = logRequestError;
