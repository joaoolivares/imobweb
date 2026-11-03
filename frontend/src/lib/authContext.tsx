'use client';

import { createContext, useContext } from 'react';
import { MerchantMembershipDto, UserDto } from '@/lib/auth.types';

export const AuthContext = createContext<{
  token: string | null;
  user: UserDto | null;
  merchants: MerchantMembershipDto[];
  login: (email: string, password: string) => Promise<void>;
  switchMerchant: (idSeller: string) => Promise<void>;
  createMerchant: (name: string) => Promise<void>;
  switchingMerchant: boolean;
  logout: () => void;
  loading: boolean;
  error: string | null;
  fetch: (input: RequestInfo, init?: RequestInit) => Promise<Response>;
} | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}