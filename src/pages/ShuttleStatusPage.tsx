import { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Card,
  Group,
  Loader,
  Progress,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { AlertCircle, BatteryCharging, Bot, MapPin } from 'lucide-react';
import { ApiError, api } from '../api/client';
import type { ShuttleStatus } from '../types';

export function ShuttleStatusPage() {
  const [shuttle, setShuttle] = useState<ShuttleStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getShuttleStatus()
      .then((data) => {
        setShuttle(data);
        setError(null);
      })
      .catch((err) => {
        setError(
          err instanceof ApiError ? err.message : 'Failed to load shuttle status.'
        );
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Group justify="center" py="xl">
        <Loader />
      </Group>
    );
  }

  if (error || !shuttle) {
    return (
      <Alert color="red" icon={<AlertCircle size={16} />}>
        {error || 'Shuttle data unavailable.'}
      </Alert>
    );
  }

  const batteryColor =
    shuttle.battery_percent >= 50
      ? 'green'
      : shuttle.battery_percent >= 20
      ? 'yellow'
      : 'red';

  return (
    <Stack gap="md">
      <div>
        <Title order={2}>Shuttle Status</Title>
        <Text size="sm" c="dimmed">
          Database-backed telemetry for the warehouse transfer shuttle
        </Text>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <Card withBorder padding="lg" radius="md">
          <Group justify="space-between" mb="xs">
            <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
              Shuttle Identifier
            </Text>
            <Bot size={18} color="#4f46e5" />
          </Group>
          <Title order={3} data-testid="shuttle-identifier">
            {shuttle.identifier}
          </Title>
          <Text size="xs" c="dimmed" mt={4}>
            Home / Transfer Point: {shuttle.current_location}
          </Text>
        </Card>

        <Card withBorder padding="lg" radius="md">
          <Group justify="space-between" mb="xs">
            <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
              Operational Status
            </Text>
            <MapPin size={18} color="#0d9488" />
          </Group>
          <Badge size="xl" color="indigo" variant="light" data-testid="shuttle-status">
            {shuttle.status}
          </Badge>
          <Text size="xs" c="dimmed" mt={8}>
            Last synced: {new Date(shuttle.updated_at).toLocaleString()}
          </Text>
        </Card>

        <Card withBorder padding="lg" radius="md">
          <Group justify="space-between" mb="xs">
            <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
              Battery Level
            </Text>
            <BatteryCharging size={18} color="#16a34a" />
          </Group>
          <Title order={3} data-testid="shuttle-battery">
            {shuttle.battery_percent}%
          </Title>
          <Progress
            value={shuttle.battery_percent}
            color={batteryColor}
            size="lg"
            radius="xl"
            mt="sm"
            aria-label={`Battery ${shuttle.battery_percent} percent`}
          />
        </Card>
      </SimpleGrid>
    </Stack>
  );
}
