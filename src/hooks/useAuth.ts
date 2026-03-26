import { useState, useEffect } from 'react';
import { signUp, confirmSignUp, signIn, signOut, getCurrentUser } from '../services/authService';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthUser {
  email: string;
  token: string;
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  useEffect(() => {
    getCurrentUser().then((u) => {
      setUser(u);
      setStatus(u ? 'authenticated' : 'unauthenticated');
    });
  }, []);

  const handleSignUp = async (email: string, password: string) => {
    await signUp(email, password);
  };

  const handleConfirm = async (email: string, code: string) => {
    await confirmSignUp(email, code);
  };

  const handleSignIn = async (email: string, password: string) => {
    const token = await signIn(email, password);
    const u = await getCurrentUser();
    setUser(u);
    setStatus('authenticated');
    return token;
  };

 const handleSignOut = () => {
  signOut();
  setUser(null);
  setStatus('unauthenticated');
  localStorage.removeItem('tabemo-saved-recipes'); 
};

  return {
    user,
    status,
    signUp: handleSignUp,
    confirm: handleConfirm,
    signIn: handleSignIn,
    signOut: handleSignOut,
  };
}