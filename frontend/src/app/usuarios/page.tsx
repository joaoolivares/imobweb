'use client';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/lib/authContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UsersTable } from '@/components/users/UsersTable';
import { Role } from '@/lib/role';

interface UserListItem {
  id: string;
  name: string;
  email: string;
  role: Role;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export default function UsersPage() {
  const { user, fetch: authFetch } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<Role>(Role.SELLER);
  const [linkingMember, setLinkingMember] = useState(false);
  const [membershipMessage, setMembershipMessage] = useState<string | null>(null);
  const [membershipError, setMembershipError] = useState<string | null>(null);

  useEffect(() => {
    if (user && !(user.role === Role.OWNER || user.role === Role.ADMIN)) {
      router.push('/');
      return;
    }
  }, [user, router]);

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch users');
        }

        const data = await response.json();
        setUsers(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchUsers();
    }
  }, [user, authFetch]);

  const handleLinkMember = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLinkingMember(true);
    setMembershipError(null);
    setMembershipMessage(null);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/merchant-membership`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: memberEmail.trim(), role: memberRole }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        const message = Array.isArray(errorData.message) ? errorData.message.join('; ') : errorData.message;
        throw new Error(message || 'Não foi possível vincular o usuário.');
      }
      const linkedUser = await response.json();
      setUsers((current) => current.some((item) => item.id === linkedUser.id)
        ? current.map((item) => item.id === linkedUser.id ? linkedUser : item)
        : [...current, linkedUser]);
      setMemberEmail('');
      setMembershipMessage('Usuário vinculado à revenda ativa.');
    } catch (cause) {
      setMembershipError(cause instanceof Error ? cause.message : 'Erro ao vincular usuário.');
    } finally {
      setLinkingMember(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">Loading users...</div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="p-4 bg-destructive/10 text-destructive border border-destructive rounded-md">
          <p>{error}</p>
          <Button onClick={() => setError(null)} variant="ghost">
            Dismiss
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Usuários & acessos</h1>
          {(user.role === Role.OWNER || user.role === Role.ADMIN) ? (
            <Button
              type="button"
              onClick={() => router.push('/usuarios/new')}
              variant="primary"
            >
              Novo Usuário
            </Button>
          ) : null}
        </div>
        {(user.role === Role.OWNER || user.role === Role.ADMIN) && (
          <form onSubmit={handleLinkMember} className="grid gap-4 rounded-xl border border-[#e0e3e5] bg-white p-5 shadow-sm md:grid-cols-[minmax(0,1fr)_220px_auto] md:items-end">
            <div className="space-y-2">
              <Label htmlFor="member-email">Vincular usuário existente à revenda</Label>
              <Input id="member-email" type="email" value={memberEmail} onChange={(event) => setMemberEmail(event.target.value)} placeholder="usuario@empresa.com" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="member-role">Papel nesta revenda</Label>
              <Select id="member-role" value={memberRole} onChange={(event) => setMemberRole(event.target.value as Role)}>
                {Object.values(Role)
                  .filter((role) => user.role === Role.OWNER || (role !== Role.OWNER && role !== Role.ADMIN))
                  .map((role) => <option key={role} value={role}>{role}</option>)}
              </Select>
            </div>
            <Button type="submit" disabled={linkingMember} variant="secondary" className="border border-[#e0e3e5] bg-white">
              {linkingMember ? 'Vinculando...' : 'Vincular usuário'}
            </Button>
            {(membershipMessage || membershipError) && (
              <p role={membershipError ? 'alert' : 'status'} className={`text-sm md:col-span-3 ${membershipError ? 'text-destructive' : 'text-emerald-700'}`}>
                {membershipError ?? membershipMessage}
              </p>
            )}
          </form>
        )}
        <UsersTable users={users} />
      </div>
    </DashboardLayout>
  );
}