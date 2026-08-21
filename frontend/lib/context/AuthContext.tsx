'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { UserProfile } from '@/types/officer';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (payload: { name: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  requireAuth: (action: () => void) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    // 1. Check active Supabase Auth session
    const getInitialSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session && session.user) {
          const userMeta = session.user.user_metadata || {};
          const profile: UserProfile = {
            id: session.user.id,
            name: userMeta.name || session.user.email?.split('@')[0] || 'User',
            email: session.user.email || '',
            avatar_url: userMeta.avatar_url || null,
            joined_at: session.user.created_at?.slice(0, 10)
          };
          setUser(profile);
          setToken(session.access_token);
        }
      } catch (err) {
        console.warn('Supabase getSession error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    getInitialSession();

    // 2. Listen to Supabase Auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session && session.user) {
        const userMeta = session.user.user_metadata || {};
        const profile: UserProfile = {
          id: session.user.id,
          name: userMeta.name || session.user.email?.split('@')[0] || 'User',
          email: session.user.email || '',
          avatar_url: userMeta.avatar_url || null,
          joined_at: session.user.created_at?.slice(0, 10)
        };
        setUser(profile);
        setToken(session.access_token);
        setIsAuthModalOpen(false);
      } else {
        setUser(null);
        setToken(null);
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  const requireAuth = (action: () => void) => {
    if (user) {
      action();
    } else {
      openAuthModal();
    }
  };

  const login = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: pass
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data.user) {
        const userMeta = data.user.user_metadata || {};
        const profile: UserProfile = {
          id: data.user.id,
          name: userMeta.name || data.user.email?.split('@')[0] || 'User',
          email: data.user.email || '',
          avatar_url: userMeta.avatar_url || null,
          joined_at: data.user.created_at?.slice(0, 10)
        };
        setUser(profile);
        if (data.session) {
          setToken(data.session.access_token);
        }
        setIsAuthModalOpen(false);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: { name: string; email: string; password: string }) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: payload.email.trim(),
        password: payload.password,
        options: {
          data: {
            name: payload.name.trim()
          }
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data.user) {
        const userMeta = data.user.user_metadata || {};
        const profile: UserProfile = {
          id: data.user.id,
          name: userMeta.name || payload.name,
          email: data.user.email || payload.email,
          avatar_url: null,
          joined_at: data.user.created_at?.slice(0, 10)
        };
        setUser(profile);
        if (data.session) {
          setToken(data.session.access_token);
        }
        setIsAuthModalOpen(false);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Sign out warning:', err);
    }
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        logout,
        isAuthenticated: !!user,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        requireAuth
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
