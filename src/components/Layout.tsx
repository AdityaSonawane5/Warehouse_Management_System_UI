import React from 'react';
import {
  AppShell,
  Badge,
  Burger,
  Button,
  Group,
  NavLink,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  BarChart3,
  Bot,
  LayoutGrid,
  LogOut,
  Users,
  Warehouse,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_COLOR: Record<string, string> = {
  admin: 'indigo',
  auditor: 'teal',
  technician: 'orange',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const [opened, { toggle, close }] = useDisclosure();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!user) return <>{children}</>;

  const navItems = [
    {
      label: 'Warehouse Map',
      path: '/',
      icon: <LayoutGrid size={18} />,
      visible: true,
    },
    {
      label: 'Shuttle Status',
      path: '/shuttle',
      icon: <Bot size={18} />,
      visible: true,
    },
    {
      label: 'Auditor Dashboard',
      path: '/audit',
      icon: <BarChart3 size={18} />,
      visible: user.role === 'auditor' || user.role === 'admin',
    },
    {
      label: 'User Administration',
      path: '/users',
      icon: <Users size={18} />,
      visible: user.role === 'admin',
    },
  ].filter((item) => item.visible);

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: 240,
        breakpoint: 'sm',
        collapsed: { mobile: !opened },
      }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Toggle navigation" />
            <Warehouse size={22} color="#4f46e5" />
            <Title order={4} style={{ whiteSpace: 'nowrap' }}>
              GridFlow WMS
            </Title>
          </Group>

          <Group gap="sm" wrap="nowrap">
            <Group gap={6} visibleFrom="xs" wrap="nowrap">
              <Text size="sm" fw={600}>
                {user.username}
              </Text>
              <Badge color={ROLE_COLOR[user.role] || 'gray'} variant="light" tt="uppercase">
                {user.role}
              </Badge>
            </Group>
            <Button
              variant="subtle"
              color="gray"
              size="xs"
              leftSection={<LogOut size={15} />}
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              Sign out
            </Button>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md">
        <Stack justify="space-between" h="100%">
          <Stack gap={4}>
            <Group gap="xs" mb="sm" hiddenFrom="xs">
              <Text size="sm" fw={600}>
                {user.username}
              </Text>
              <Badge color={ROLE_COLOR[user.role] || 'gray'} variant="light" tt="uppercase">
                {user.role}
              </Badge>
            </Group>
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                component={Link}
                to={item.path}
                label={item.label}
                leftSection={item.icon}
                active={location.pathname === item.path}
                onClick={() => close()}
                style={{ borderRadius: 8 }}
              />
            ))}
          </Stack>

          <Text size="xs" c="dimmed">
            5×5 Shuttle Warehouse · A1 Transfer Gate
          </Text>
        </Stack>
      </AppShell.Navbar>

      <AppShell.Main style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
        {children}
      </AppShell.Main>
    </AppShell>
  );
}
