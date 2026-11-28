import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Card,
  Group,
  Loader,
  ScrollArea,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { AlertCircle, Info, Search } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiError, api } from '../api/client';
import type { AuditDashboardResponse } from '../types';

export function AuditDashboardPage() {
  const [data, setData] = useState<AuditDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api
      .getAuditDashboard()
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err) => {
        setError(
          err instanceof ApiError ? err.message : 'Failed to load audit dashboard.'
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredPallets = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.active_pallets;
    return data.active_pallets.filter(
      (p) =>
        p.pallet_number.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.item_name.toLowerCase().includes(q) ||
        p.location_code.toLowerCase().includes(q)
    );
  }, [data, search]);

  if (loading) {
    return (
      <Group justify="center" py="xl">
        <Loader />
      </Group>
    );
  }

  if (error || !data) {
    return (
      <Alert color="red" icon={<AlertCircle size={16} />}>
        {error || 'Audit data unavailable.'}
      </Alert>
    );
  }

  return (
    <Stack gap="md">
      <div>
        <Title order={2}>Auditor Dashboard</Title>
        <Text size="sm" c="dimmed">
          Read-only inventory inspection, capacity metrics, and 7-day occupancy history
        </Text>
      </div>

      <SimpleGrid cols={{ base: 2, md: 4 }} spacing="md">
        <Card withBorder padding="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
            Occupied Slots
          </Text>
          <Title order={2} c="red.7" data-testid="audit-occupied-count">
            {data.summary.occupied_count} / {data.summary.total_storage}
          </Title>
        </Card>
        <Card withBorder padding="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
            Free Slots
          </Text>
          <Title order={2} c="green.7" data-testid="audit-free-count">
            {data.summary.free_count} / {data.summary.total_storage}
          </Title>
        </Card>
        <Card withBorder padding="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
            Utilization
          </Text>
          <Title order={2}>{data.summary.utilization_percent}%</Title>
        </Card>
        <Card withBorder padding="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
            Total Stored Units
          </Text>
          <Title order={2}>{data.summary.total_units}</Title>
        </Card>
      </SimpleGrid>

      <Card withBorder padding="lg" radius="md">
        <Stack gap="sm">
          <Title order={4}>7-Day Occupancy & Free Capacity</Title>
          <div style={{ width: '100%', height: 320 }} data-testid="occupancy-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.history}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 24]} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="occupied_count"
                  name="Occupied"
                  stackId="capacity"
                  fill="#dc2626"
                />
                <Bar
                  dataKey="free_count"
                  name="Free"
                  stackId="capacity"
                  fill="#16a34a"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <Alert color="blue" variant="light" icon={<Info size={16} />}>
            {data.history_definition}
          </Alert>
        </Stack>
      </Card>

      <Card withBorder padding="lg" radius="md">
        <Stack gap="sm">
          <Group justify="space-between" wrap="wrap">
            <Title order={4}>Current Pallets in Stock ({data.active_pallets.length})</Title>
            <TextInput
              placeholder="Filter by location, pallet, barcode, or item..."
              leftSection={<Search size={15} />}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              w={{ base: '100%', sm: 320 }}
            />
          </Group>

          <ScrollArea>
            <Table striped highlightOnHover withTableBorder miw={600}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Location</Table.Th>
                  <Table.Th>Pallet #</Table.Th>
                  <Table.Th>Barcode</Table.Th>
                  <Table.Th>Item / Product</Table.Th>
                  <Table.Th>Quantity</Table.Th>
                  <Table.Th>Loaded By</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {filteredPallets.length === 0 ? (
                  <Table.Tr>
                    <Table.Td colSpan={6}>
                      <Text size="sm" c="dimmed" ta="center" py="sm">
                        No matching pallets found.
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  filteredPallets.map((p) => (
                    <Table.Tr key={p.id}>
                      <Table.Td>
                        <Badge color="red" variant="light">
                          {p.location_code}
                        </Badge>
                      </Table.Td>
                      <Table.Td fw={600}>{p.pallet_number}</Table.Td>
                      <Table.Td>{p.barcode}</Table.Td>
                      <Table.Td>{p.item_name}</Table.Td>
                      <Table.Td>{p.quantity}</Table.Td>
                      <Table.Td>{p.loaded_by_username || 'system'}</Table.Td>
                    </Table.Tr>
                  ))
                )}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        </Stack>
      </Card>

      <Card withBorder padding="lg" radius="md">
        <Stack gap="sm">
          <Title order={4}>Recent Pallet Movements</Title>
          <ScrollArea>
            <Table striped withTableBorder miw={620}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Timestamp</Table.Th>
                  <Table.Th>Action</Table.Th>
                  <Table.Th>Location</Table.Th>
                  <Table.Th>Pallet #</Table.Th>
                  <Table.Th>Item</Table.Th>
                  <Table.Th>Qty</Table.Th>
                  <Table.Th>User</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data.recent_movements.map((ev) => (
                  <Table.Tr key={ev.id}>
                    <Table.Td>{new Date(ev.created_at).toLocaleString()}</Table.Td>
                    <Table.Td>
                      <Badge color={ev.event_type === 'LOAD' ? 'green' : 'orange'} variant="light">
                        {ev.event_type}
                      </Badge>
                    </Table.Td>
                    <Table.Td fw={600}>{ev.location_code}</Table.Td>
                    <Table.Td>{ev.pallet_number}</Table.Td>
                    <Table.Td>{ev.item_name}</Table.Td>
                    <Table.Td>{ev.quantity}</Table.Td>
                    <Table.Td>{ev.performed_by_username || 'system'}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        </Stack>
      </Card>
    </Stack>
  );
}
