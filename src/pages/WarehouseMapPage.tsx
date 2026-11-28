import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Grid,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Package,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { ApiError, api } from '../api/client';
import { LoadPalletModal } from '../components/LoadPalletModal';
import { LocationDetailPanel } from '../components/LocationDetailPanel';
import { WarehouseGrid } from '../components/WarehouseGrid';
import { useAuth } from '../context/AuthContext';
import type { FloorResponse } from '../types';

const POLL_INTERVAL_MS = 3000;

export function WarehouseMapPage() {
  const { user } = useAuth();
  const [floor, setFloor] = useState<FloorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCode, setSelectedCode] = useState<string | null>('A1');

  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [initialLoadLocation, setInitialLoadLocation] = useState<string | null>(null);
  const [loadSubmitting, setLoadSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [unloading, setUnloading] = useState(false);

  const canOperateStock = user?.role === 'technician' || user?.role === 'admin';

  const fetchFloor = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setRefreshing(true);
    }
    try {
      const data = await api.getFloor();
      setFloor(data);
      setError(null);
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof ApiError ? err.message : 'Failed to load warehouse map.'
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchFloor();
  }, [fetchFloor]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchFloor({ silent: true });
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchFloor({ silent: true });
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [fetchFloor]);

  const freeLocations = useMemo(
    () =>
      floor?.locations.filter(
        (loc) => loc.location_type === 'storage' && !loc.is_occupied
      ) ?? [],
    [floor]
  );

  const selectedLocation = useMemo(
    () => floor?.locations.find((loc) => loc.code === selectedCode) ?? null,
    [floor, selectedCode]
  );

  const openLoadModal = (locationCode: string | null = null) => {
    setLoadError(null);
    setInitialLoadLocation(locationCode);
    setLoadModalOpen(true);
  };

  const handleLoadSubmit = async (payload: {
    pallet_number: string;
    barcode: string;
    item_name: string;
    quantity: number;
    destination_location: string;
  }) => {
    setLoadSubmitting(true);
    setLoadError(null);
    try {
      const res = await api.loadPallet(payload);
      setFloor(res.floor);
      setSelectedCode(payload.destination_location);
      setLoadModalOpen(false);
      notifications.show({
        title: 'Pallet Loaded',
        message: res.message,
        color: 'green',
      });
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Failed to load pallet.';
      setLoadError(message);
      await fetchFloor({ silent: true });
      throw err;
    } finally {
      setLoadSubmitting(false);
    }
  };

  const handleUnload = async (locationCode: string) => {
    setUnloading(true);
    try {
      const res = await api.unloadPallet(locationCode);
      setFloor(res.floor);
      setSelectedCode(locationCode);
      notifications.show({
        title: 'Pallet Unloaded',
        message: res.message,
        color: 'blue',
      });
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Failed to unload pallet.';
      notifications.show({
        title: 'Unload Failed',
        message,
        color: 'red',
      });
      await fetchFloor({ silent: true });
    } finally {
      setUnloading(false);
    }
  };

  if (loading && !floor) {
    return (
      <Group justify="center" py="xl">
        <Loader />
      </Group>
    );
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center" wrap="wrap">
        <div>
          <Title order={2}>Warehouse Floor Map</Title>
          <Text size="sm" c="dimmed">
            5×5 grid with transient transfer gate at A1 and 24 single-pallet storage slots
          </Text>
        </div>

        <Group gap="xs">
          {!canOperateStock && (
            <Badge color="teal" variant="light" size="lg">
              Read-only Auditor View
            </Badge>
          )}
          <Button
            variant="default"
            size="sm"
            leftSection={<RefreshCw size={15} />}
            loading={refreshing}
            onClick={() => fetchFloor()}
          >
            Refresh
          </Button>
          {canOperateStock && (
            <Button
              size="sm"
              leftSection={<Plus size={16} />}
              disabled={freeLocations.length === 0}
              onClick={() => openLoadModal(null)}
            >
              Load Pallet
            </Button>
          )}
        </Group>
      </Group>

      {error && (
        <Alert color="red" icon={<AlertCircle size={16} />}>
          {error}
        </Alert>
      )}

      {floor && (
        <>
          <Paper withBorder p="sm" radius="md">
            <Group justify="space-between" wrap="wrap" gap="sm">
              <Group gap="md" wrap="wrap">
                <Group gap={6}>
                  <Badge color="indigo" variant="outline" leftSection={<ArrowLeftRight size={12} />}>
                    A1 Transfer Point
                  </Badge>
                  <Text size="xs" c="dimmed">Transient I/O</Text>
                </Group>
                <Group gap={6}>
                  <Badge color="green" variant="light" leftSection={<CheckCircle2 size={12} />}>
                    FREE
                  </Badge>
                  <Text size="xs" fw={600} data-testid="free-count">
                    {floor.summary.free_count} / {floor.summary.total_storage} Free
                  </Text>
                </Group>
                <Group gap={6}>
                  <Badge color="red" variant="light" leftSection={<Package size={12} />}>
                    OCCUPIED
                  </Badge>
                  <Text size="xs" fw={600} data-testid="occupied-count">
                    {floor.summary.occupied_count} / {floor.summary.total_storage} Occupied
                  </Text>
                </Group>
              </Group>

              <Text size="xs" c="dimmed">
                Auto-syncing every 3s · Last update{' '}
                {new Date(floor.server_time).toLocaleTimeString()}
              </Text>
            </Group>
          </Paper>

          <Grid gutter="md" align="start">
            <Grid.Col span={{ base: 12, md: 7, lg: 8 }}>
              <Card withBorder padding="md" radius="md">
                <WarehouseGrid
                  locations={floor.locations}
                  selectedCode={selectedCode}
                  onSelect={(loc) => setSelectedCode(loc.code)}
                />
              </Card>
            </Grid.Col>

            <Grid.Col span={{ base: 12, md: 5, lg: 4 }}>
              <LocationDetailPanel
                location={selectedLocation}
                canOperateStock={canOperateStock}
                unloading={unloading}
                onRequestLoadAt={(code) => openLoadModal(code)}
                onUnload={handleUnload}
              />
            </Grid.Col>
          </Grid>
        </>
      )}

      <LoadPalletModal
        opened={loadModalOpen}
        onClose={() => setLoadModalOpen(false)}
        freeLocations={freeLocations}
        initialLocation={initialLoadLocation}
        submitting={loadSubmitting}
        error={loadError}
        onSubmit={handleLoadSubmit}
      />
    </Stack>
  );
}
