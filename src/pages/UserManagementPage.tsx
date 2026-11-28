import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Loader,
  Modal,
  PasswordInput,
  ScrollArea,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { AlertCircle, KeyRound, Plus, Trash2, UserCheck, UserX } from 'lucide-react';
import { ApiError, api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { User, UserRole } from '../types';

export function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('technician');
  const [createError, setCreateError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await api.listUsers();
      setUsers(res.users);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setSaving(true);
    try {
      const res = await api.createUser({
        username: newUsername.trim(),
        password: newPassword,
        role: newRole,
      });
      setUsers((prev) => [...prev, res.user].sort((a, b) => a.username.localeCompare(b.username)));
      setCreateOpen(false);
      setNewUsername('');
      setNewPassword('');
      setNewRole('technician');
      notifications.show({
        title: 'User Created',
        message: `Account '${res.user.username}' created as ${res.user.role}.`,
        color: 'green',
      });
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : 'Failed to create user.');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (target: User, role: UserRole) => {
    try {
      const res = await api.updateUser(target.id, { role });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
      notifications.show({
        title: 'Role Updated',
        message: `'${target.username}' is now ${res.user.role}.`,
        color: 'indigo',
      });
    } catch (err) {
      notifications.show({
        title: 'Update Failed',
        message: err instanceof ApiError ? err.message : 'Could not update role.',
        color: 'red',
      });
    }
  };

  const handleToggleActive = async (target: User) => {
    try {
      const res = await api.updateUser(target.id, { is_active: !target.is_active });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
      notifications.show({
        title: res.user.is_active ? 'Access Enabled' : 'Access Disabled',
        message: `User '${target.username}' is now ${res.user.is_active ? 'active' : 'disabled'}.`,
        color: res.user.is_active ? 'green' : 'orange',
      });
    } catch (err) {
      notifications.show({
        title: 'Action Failed',
        message: err instanceof ApiError ? err.message : 'Could not update status.',
        color: 'red',
      });
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError(null);
    setSaving(true);
    try {
      const res = await api.resetUserPassword(resetTarget.id, resetPassword);
      setResetTarget(null);
      setResetPassword('');
      notifications.show({
        title: 'Password Reset',
        message: res.message,
        color: 'green',
      });
    } catch (err) {
      setResetError(err instanceof ApiError ? err.message : 'Failed to reset password.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await api.deleteUser(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      setDeleteTarget(null);
      notifications.show({
        title: 'Access Removed',
        message: res.message,
        color: 'blue',
      });
    } catch (err) {
      notifications.show({
        title: 'Delete Failed',
        message: err instanceof ApiError ? err.message : 'Could not remove user.',
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Group justify="center" py="xl">
        <Loader />
      </Group>
    );
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" wrap="wrap">
        <div>
          <Title order={2}>User Administration</Title>
          <Text size="sm" c="dimmed">
            Create users, assign roles, reset passwords, and revoke account access
          </Text>
        </div>
        <Button
          leftSection={<Plus size={16} />}
          onClick={() => {
            setCreateError(null);
            setCreateOpen(true);
          }}
        >
          Create User
        </Button>
      </Group>

      {error && (
        <Alert color="red" icon={<AlertCircle size={16} />}>
          {error}
        </Alert>
      )}

      <Card withBorder padding="md" radius="md">
        <ScrollArea>
          <Table striped highlightOnHover withTableBorder miw={720}>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Username</Table.Th>
                <Table.Th>Role</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {users.map((u) => {
                const isSelf = currentUser?.id === u.id;
                return (
                  <Table.Tr key={u.id} data-testid={`user-row-${u.username}`}>
                    <Table.Td fw={600}>
                      {u.username}{' '}
                      {isSelf && (
                        <Badge size="xs" variant="outline" ml={4}>
                          You
                        </Badge>
                      )}
                    </Table.Td>
                    <Table.Td w={180}>
                      <Select
                        aria-label={`Role for ${u.username}`}
                        size="xs"
                        value={u.role}
                        disabled={isSelf}
                        data={[
                          { value: 'technician', label: 'Technician' },
                          { value: 'auditor', label: 'Auditor' },
                          { value: 'admin', label: 'Admin' },
                        ]}
                        onChange={(val) => {
                          if (val && val !== u.role) {
                            handleRoleChange(u, val as UserRole);
                          }
                        }}
                      />
                    </Table.Td>
                    <Table.Td>
                      <Badge color={u.is_active ? 'green' : 'gray'} variant="light">
                        {u.is_active ? 'Active' : 'Disabled'}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs" wrap="nowrap">
                        <Button
                          size="xs"
                          variant="light"
                          leftSection={<KeyRound size={14} />}
                          onClick={() => {
                            setResetError(null);
                            setResetPassword('');
                            setResetTarget(u);
                          }}
                        >
                          Reset Password
                        </Button>
                        <Button
                          size="xs"
                          variant="light"
                          color={u.is_active ? 'orange' : 'green'}
                          disabled={isSelf}
                          leftSection={u.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                          onClick={() => handleToggleActive(u)}
                        >
                          {u.is_active ? 'Disable' : 'Enable'}
                        </Button>
                        <Button
                          size="xs"
                          variant="light"
                          color="red"
                          disabled={isSelf}
                          leftSection={<Trash2 size={14} />}
                          onClick={() => setDeleteTarget(u)}
                        >
                          Remove
                        </Button>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </ScrollArea>
      </Card>

      <Modal
        opened={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New User"
        centered
      >
        <form onSubmit={handleCreateUser}>
          <Stack gap="sm">
            {createError && (
              <Alert color="red" icon={<AlertCircle size={16} />} variant="light">
                {createError}
              </Alert>
            )}
            <TextInput
              label="Username"
              placeholder="e.g. night_tech"
              value={newUsername}
              onChange={(e) => setNewUsername(e.currentTarget.value)}
              required
            />
            <PasswordInput
              label="Initial Password"
              placeholder="Minimum 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.currentTarget.value)}
              required
            />
            <Select
              label="Role"
              value={newRole}
              onChange={(v) => setNewRole((v as UserRole) || 'technician')}
              data={[
                { value: 'technician', label: 'Technician' },
                { value: 'auditor', label: 'Auditor' },
                { value: 'admin', label: 'Admin' },
              ]}
              required
            />
            <Group justify="flex-end" mt="xs">
              <Button variant="default" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Create User
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      <Modal
        opened={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reset Password — ${resetTarget?.username ?? ''}`}
        centered
      >
        <form onSubmit={handleResetPassword}>
          <Stack gap="sm">
            {resetError && (
              <Alert color="red" icon={<AlertCircle size={16} />} variant="light">
                {resetError}
              </Alert>
            )}
            <PasswordInput
              label="New Password"
              placeholder="Minimum 8 characters"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.currentTarget.value)}
              required
            />
            <Group justify="flex-end" mt="xs">
              <Button variant="default" onClick={() => setResetTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Update Password
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      <Modal
        opened={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Remove Access — ${deleteTarget?.username ?? ''}`}
        centered
      >
        <Stack gap="md">
          <Text size="sm">
            Permanently remove account <strong>{deleteTarget?.username}</strong>? Historical
            pallet movement logs will preserve the username for auditing.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button color="red" loading={saving} onClick={handleDeleteUser}>
              Remove User
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
