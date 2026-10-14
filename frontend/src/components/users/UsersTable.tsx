'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/controls';
import { useAuth } from '@/lib/authContext';
import { useState } from 'react';
import { Role } from '@/lib/role';

interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  tenantId: string;
  createdAt: Date;
  updatedAt: Date;
  isActive?: boolean; // Assuming this field exists for activate/deactivate
}

interface UsersTableProps {
  users: User[];
}

export function UsersTable({ users }: UsersTableProps) {
  const { fetch: authFetch, user: authUser } = useAuth();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete user');
      }

      // Remove the user from the list
      setUsers(users.filter(user => user.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleStatus = async (user: User) => {
    setTogglingId(user.id);
    try {
      const newStatus = !(user.isActive ?? false); // Toggle the status
      const response = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/${user.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isActive: newStatus }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update user status');
      }

      // Update the user in the list
      setUsers(users.map(u => (u.id === user.id ? { ...u, isActive: newStatus } : u)));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left text-foreground">
        <thead>
          <tr className="border-b">
            <th className="p-4 align-middle">ID</th>
            <th className="p-4 align-middle">Nome</th>
            <th className="p-4 align-middle">Email</th>
            <th className="p-4 align-middle">Papel</th>
            <th className="p-4 align-middle">Criado em</th>
            <th className="p-4 align-middle">Status</th>
            <th className="p-4 align-middle">Ações</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {users.map((user) => (
            <tr key={user.id} className="hover:bg-muted">
              <td className="p-4 align-middle">{user.id}</td>
              <td className="p-4 align-middle">{user.name}</td>
              <td className="p-4 align-middle">{user.email}</td>
              <td className="p-4 align-middle">
                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${user.role === Role.OWNER ? 'bg-primary/10 text-primary' : user.role === Role.ADMIN ? 'bg-secondary/10 text-secondary' : user.role === Role.MANAGER ? 'bg-accent/10 text-accent' : user.role === Role.SELLER ? 'bg-destructive/10 text-destructive' : 'bg-muted/10 text-muted-foreground'}`}>
                  {user.role}
                </span>
              </td>
              <td className="p-4 align-middle">{new Date(user.createdAt).toLocaleDateString()}</td>
              <td className="p-4 align-middle">
                {user.isActive !== undefined ? (
                  <div className="flex items-center">
                    <Checkbox
                      checked={user.isActive ?? false}
                      onChange={() => {
                        // We handle the toggle via the button below to avoid double firing
                        // We'll just update the state optimistically and let the button handle the API call
                        // We'll just update the state optimistically and let the button handle the API call
                        // But we want the checkbox to reflect the current state, so we don't update it here.
                        // Instead, we'll rely on the button to update the state.
                        // We'll leave this empty and handle the toggle via the button.
                      }}
                      disabled={togglingId === user.id}
                      className="mr-2 h-4 w-4"
                    />
                    <span className="text-sm">{user.isActive ? 'Ativo' : 'Inativo'}</span>
                  </div>
                ) : (
                  <span className="text-muted-foreground">N/A</span>
                )}
              </td>
              <td className="p-4 align-middle space-x-2">
                {/* Only show action buttons for OWNER and ADMIN */}
                {(authUser.role === Role.OWNER || authUser.role === Role.ADMIN) && (
                  <>
                    {/* Edit button */}
                    <Button
                      href={`/usuarios/${user.id}/edit`}
                      variant="ghost"
                      size="icon"
                      aria-label={`Editar usuário ${user.name}`}
                      passHref
                      legacyBehavior
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002 2v-7" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-3-1 1-3 9-9z" />
                      </svg>
                    </Button>

                    {/* Activate/Deactivate button */}
                    {user.isActive !== undefined && (
                      <Button
                        variant={user.isActive ? 'danger' : 'secondary'}
                        onClick={() => handleToggleStatus(user)}
                        disabled={togglingId === user.id}
                        aria-label={user.isActive ? `Desativar usuário ${user.name}` : `Ativar usuário ${user.name}`}
                      >
                        {user.isActive ? 'Desativar' : 'Ativar'}
                      </Button>
                    )}

                    {/* Delete button */}
                    <Button
                      variant="destructive"
                      onClick={() => handleDelete(user.id)}
                      disabled={deletingId === user.id}
                      aria-label={`Excluir usuário ${user.name}`}
                    >
                      {deletingId === user.id ? 'Excluindo...' : 'Excluir'}
                    </Button>
                  </>
                )}
              </td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr>
              <td className="p-4 text-center" colSpan="7">
                Nenhum usuário encontrado.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}