import { useCallback, useEffect, useState } from 'preact/hooks';
import { SIGN_IN_POLL_MS, type SignIn, type SignInInput } from '../model';
import { cancelSignIn, errorMessage, getSignIn, sendSignInRedirect, startSignIn } from '../service';

/**
 * Signing in to a service through a browser: begun here, allowed on the service's own page, and
 * followed until the service has answered. `onConnected` runs once it has, when the connection
 * is there to be listed.
 */
export function useSignIn(onConnected: () => void) {
  const [signIn, setSignIn] = useState<SignIn | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const pendingName = signIn?.status === 'pending' ? signIn.name : null;

  useEffect(() => {
    if (pendingName === null) {
      return;
    }

    const poll = setInterval(async () => {
      const { data } = await getSignIn(pendingName);

      if (data) {
        setSignIn(data);
      }
    }, SIGN_IN_POLL_MS);

    return () => clearInterval(poll);
  }, [pendingName]);

  useEffect(() => {
    if (signIn?.status === 'approved') {
      onConnected();
    }
  }, [signIn?.status, onConnected]);

  /** Resolves true when the sign-in began. */
  const start = useCallback(async (input: SignInInput) => {
    setStarting(true);

    const { data, error: failure } = await startSignIn(input);

    setStarting(false);
    setSignIn(data ?? null);
    setError(data ? null : errorMessage(failure));

    return Boolean(data);
  }, []);

  const sendRedirect = useCallback(
    async (url: string) => {
      if (signIn) {
        await sendSignInRedirect(signIn.name, url);
      }
    },
    [signIn],
  );

  /** Gives up a sign-in under way, or puts away one that has ended. */
  const close = useCallback(async () => {
    if (signIn) {
      await cancelSignIn(signIn.name);
    }

    setSignIn(null);
  }, [signIn]);

  return { signIn, error, starting, start, sendRedirect, close };
}
