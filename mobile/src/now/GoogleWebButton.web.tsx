import { useEffect, useRef } from 'react';
import type { GoogleButtonProps } from './GoogleWebButton';

type Identity = {
  initialize: (options: { client_id: string; callback: (result: { credential?: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: object) => void;
};
let loading: Promise<Identity> | undefined;
function loadIdentity() {
  const identity = () => (window as Window & { google?: { accounts?: { id?: Identity } } }).google?.accounts?.id;
  const existing = identity();
  if (existing) return Promise.resolve(existing);
  if (!loading) loading = new Promise<Identity>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      const sdk = identity();
      if (sdk) resolve(sdk);
      else reject(new Error('Google sign-in could not start.'));
    };
    script.onerror = () => reject(new Error('Google sign-in could not load. Check your connection or continue with email.'));
    document.head.appendChild(script);
  }).catch((error) => { loading = undefined; throw error; });
  return loading;
}

export default function GoogleWebButton({ clientId, onCredential, onError }: GoogleButtonProps) {
  const host = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onCredential, onError });
  useEffect(() => { callbacks.current = { onCredential, onError }; }, [onCredential, onError]);
  useEffect(() => {
    let active = true;
    const container = host.current;
    loadIdentity().then((sdk) => {
      if (!active || !container) return;
      sdk.initialize({ client_id: clientId, callback: ({ credential }) => {
        if (active && credential) callbacks.current.onCredential(credential);
      } });
      sdk.renderButton(container, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with' });
    }).catch((error: Error) => { if (active) callbacks.current.onError(error.message); });
    return () => { active = false; container?.replaceChildren(); };
  }, [clientId]);
  return <div ref={host} aria-label="Continue with Google" style={{ minHeight: 44, alignSelf: 'center' }} />;
}
