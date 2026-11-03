'use client';

import { useState, useCallback, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CarFront } from 'lucide-react';
import { MerchantMembershipDto, UserDto } from '@/lib/auth.types';
import { AuthContext } from '@/lib/authContext';
import DashboardLayout from '@/components/layout/DashboardLayout';

const AUTH_TOKEN_STORAGE_KEY = 'autocarro_access_token';

export function AuthWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserDto | null>(null);
  const [merchants, setMerchants] = useState<MerchantMembershipDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [switchingMerchant, setSwitchingMerchant] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    const restoreSession = async () => {
      const storedToken = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${storedToken}` },
        });
        if (!response.ok) {
          throw new Error('Stored session is no longer valid');
        }

        const profile = await response.json();
        const merchantsResponse = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/merchants`, {
          headers: { Authorization: `Bearer ${storedToken}` },
        });
        if (!merchantsResponse.ok) throw new Error('Could not load merchant memberships');
        const merchantMemberships: MerchantMembershipDto[] = await merchantsResponse.json();
        if (!cancelled) {
          setToken(storedToken);
          setUser(profile);
          setMerchants(merchantMemberships);
        }
      } catch {
        localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
        if (!cancelled) {
          setToken(null);
          setUser(null);
          setMerchants([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  // Memoized fetch function that attaches token and handles 401
  const fetchFn = useCallback(
    async (input: RequestInfo, init?: RequestInit) => {
      // Clone the init object to avoid mutating the original
      const clonedInit = init ? { ...init } : {};

      // If we have a token, attach it to the headers
      if (token) {
        if (clonedInit.headers === undefined) {
          clonedInit.headers = { Authorization: `Bearer ${token}` };
        } else if (clonedInit.headers instanceof Headers) {
          clonedInit.headers.set('Authorization', `Bearer ${token}`);
        } else if (Array.isArray(clonedInit.headers)) {
          clonedInit.headers.push(['Authorization', `Bearer ${token}`]);
        } else {
          // Assume it's a plain object
          clonedInit.headers = {
            ...(clonedInit.headers as Record<string, string>),
            Authorization: `Bearer ${token}`,
          };
        }
      }

      const response = await fetch(input, clonedInit);

      // If we get a 401, we log out the user
      if (response.status === 401) {
        setToken(null);
        setUser(null);
        setMerchants([]);
        localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
        // The layout will handle the redirect on the next effect run
      }

      return response;
    },
    [token]
  );

  // Login function
  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const loginResponse = await fetchFn(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!loginResponse.ok) {
        const errorData = await loginResponse.json();
        throw new Error(errorData.message || 'Login failed');
      }

      const loginData = await loginResponse.json();
      const accessToken = loginData.access_token as string | undefined;
      if (!accessToken) {
        throw new Error('Login response did not include an access token');
      }

      // Fetch user profile using the token we just received
      const profileResponse = await fetchFn(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/me`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!profileResponse.ok) {
        throw new Error('Failed to fetch user profile');
      }

      const profileData = await profileResponse.json();
      const merchantsResponse = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/merchants`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!merchantsResponse.ok) throw new Error('Failed to load merchant memberships');
      const merchantMemberships: MerchantMembershipDto[] = await merchantsResponse.json();
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, accessToken);
      setToken(accessToken);
      setUser(profileData);
      setMerchants(merchantMemberships);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      setToken(null);
      setUser(null);
      setMerchants([]);
    } finally {
      setLoading(false);
    }
  }, [fetchFn]);

  // Logout function
  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setMerchants([]);
  }, []);

  const switchMerchant = useCallback(async (idSeller: string) => {
    setSwitchingMerchant(true);
    setError(null);
    try {
      const response = await fetchFn(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/merchant/switch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idSeller }),
      });
      if (!response.ok) {
        const errorResponse = await response.json();
        throw new Error(errorResponse.message || 'Não foi possível trocar de revenda.');
      }

      const { access_token: nextToken } = await response.json() as { access_token: string };
      const headers = { Authorization: `Bearer ${nextToken}` };
      const [profileResponse, merchantsResponse] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/me`, { headers }),
        fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/merchants`, { headers }),
      ]);
      if (!profileResponse.ok || !merchantsResponse.ok) {
        throw new Error('Não foi possível carregar o contexto da revenda.');
      }

      const [profile, merchantMemberships] = await Promise.all([
        profileResponse.json() as Promise<UserDto>,
        merchantsResponse.json() as Promise<MerchantMembershipDto[]>,
      ]);
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, nextToken);
      setToken(nextToken);
      setUser(profile);
      setMerchants(merchantMemberships);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao trocar de revenda.';
      setError(message);
      throw err;
    } finally {
      setSwitchingMerchant(false);
    }
  }, [fetchFn, router]);

  const createMerchant = useCallback(async (name: string) => {
    const response = await fetchFn(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/merchants`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    if (!response.ok) {
      const errorResponse = await response.json().catch(() => ({}));
      const message = Array.isArray(errorResponse.message) ? errorResponse.message.join('; ') : errorResponse.message;
      throw new Error(message || 'Não foi possível criar a revenda.');
    }
    const created = await response.json() as MerchantMembershipDto;
    await switchMerchant(created.idSeller);
  }, [fetchFn, switchMerchant]);

  // Auth check and redirect
  useEffect(() => {
    if (loading) return;

    // If not on login page and no user, redirect to login
    if (pathname !== '/login' && !user) {
      router.push('/login');
      return;
    }

    // If on login page and user exists, redirect to home
    if (pathname === '/login' && user) {
      router.push('/');
      return;
    }
  }, [pathname, user, loading, router]);

  // Show loading indicator while checking auth state
  if (loading || (pathname === '/login' && Boolean(user))) {
    return (
      <div role="status" aria-live="polite" className="fixed inset-0 z-[100] grid place-items-center bg-[#f7f9fb] px-6 text-[#191c1e]">
        <div className="flex w-full max-w-sm flex-col items-center text-center">
          <div className="mb-8 flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-xl bg-[#b70011] text-white shadow-sm">
              <CarFront className="size-5" />
            </span>
            <span className="text-sm font-bold uppercase tracking-wide [font-family:'Space_Grotesk',sans-serif]">RevendaWebCar Gestão</span>
          </div>
          <div aria-hidden="true" className="relative mb-5 h-10 w-72 max-w-[75vw] overflow-hidden">
            <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-[#cfd5dc]" />
            <div className="revendawebcar-loading-car absolute bottom-1 flex w-8 items-center justify-center text-[#b70011]">
              <CarFront className="size-7 drop-shadow-sm" />
            </div>
          </div>
          <p className="text-sm font-semibold">Preparando seu showroom</p>
          <p className="mt-1 text-xs text-[#667085]">Carregando seus dados e veículos...</p>
          <div className="mt-5 h-1 w-40 overflow-hidden rounded-full bg-[#e3e7eb]">
            <div className="revendawebcar-loading-progress h-full w-1/3 rounded-full bg-[#dc2626]" />
          </div>
        </div>
      </div>
    );
  }

  const value = {
    token,
    user,
    merchants,
    login,
    logout,
    switchMerchant,
    createMerchant,
    switchingMerchant,
    loading,
    error,
    fetch: fetchFn,
  };
  const isPublicRoute = pathname === '/login'
    || pathname === '/public'
    || pathname.startsWith('/public/')
    || pathname === '/veiculos/public'
    || pathname.startsWith('/veiculos/public/');
  const page = user && !isPublicRoute
    ? <DashboardLayout renderShell>{children}</DashboardLayout>
    : children;

  return (
    <AuthContext.Provider value={value}>
      {page}
    </AuthContext.Provider>
  );
}