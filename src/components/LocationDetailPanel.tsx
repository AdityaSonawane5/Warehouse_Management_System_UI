import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Modal,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { ArrowLeftRight, CheckCircle2, Package, Plus, Trash2 } from 'lucide-react';
import type { WarehouseLocation } from '../types';

interface LocationDetailPanelProps {
  location: WarehouseLocation | null;
  canOperateStock: boolean;
  unloading: boolean;
  onRequestLoadAt: (locationCode: string) => void;
  onUnload: (locationCode: string) => Promise<void>;
}

export function LocationDetailPanel({
  location,
  canOperateStock,
  unloading,
  onRequestLoadAt,
  onUnload,
}: LocationDetailPanelProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!location) {
    return (
      <Card withBorder padding="lg" radius="md">
        <Stack gap="xs">
          <Title order={5}>Location Inspector</Title>
          <Text size="sm" c="dimmed">
            Select any cell on the 5×5 warehouse floor map to inspect pallet details,
            transfer point rules, or trigger stock actions.
          </Text>
        </Stack>
      </Card>
    );
  }

  const isTransfer = location.location_type === 'transfer';
  const pallet = location.pallet;

  return (
    <>
      <Card withBorder padding="lg" radius="md" data-testid="location-detail-panel">
        <Stack gap="sm">
          <Group justify="space-between" align="center">
            <Group gap="xs">
              <Title order={4}>Location {location.code}</Title>
            </Group>
            {isTransfer ? (
              <Badge color="indigo" leftSection={<ArrowLeftRight size={12} />}>
                Transfer Point
              </Badge>
            ) : location.is_occupied ? (
              <Badge color="red" leftSection={<Package size={12} />}>
                Occupied
              </Badge>
            ) : (
              <Badge color="green" leftSection={<CheckCircle2 size={12} />}>
                Free Storage
              </Badge>
            )}
          </Group>

          <Divider />

          {isTransfer ? (
            <Alert color="indigo" variant="light" title="Transient I/O Gate (A1)">
              Pallets enter the warehouse at A1 before immediate shuttle transfer to one
              of the 24 storage locations, and unloaded pallets return to A1 and exit stock
              automatically. A1 never holds stored inventory.
            </Alert>
          ) : pallet ? (
            <Stack gap="xs">
              <Group justify="space-between">
                <Text size="sm" c="dimmed">Pallet Number</Text>
                <Text size="sm" fw={700}>{pallet.pallet_number}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="sm" c="dimmed">Barcode</Text>
                <Text size="sm" fw={600}>{pallet.barcode}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="sm" c="dimmed">Item / Product</Text>
                <Text size="sm" fw={600}>{pallet.item_name}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="sm" c="dimmed">Quantity</Text>
                <Text size="sm" fw={700}>{pallet.quantity}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="sm" c="dimmed">Loaded By</Text>
                <Text size="sm">{pallet.loaded_by_username || 'system'}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="sm" c="dimmed">Loaded At</Text>
                <Text size="sm">{new Date(pallet.loaded_at).toLocaleString()}</Text>
              </Group>

              {canOperateStock && (
                <>
                  <Divider my="xs" />
                  <Button
                    color="red"
                    variant="light"
                    leftSection={<Trash2 size={16} />}
                    loading={unloading}
                    onClick={() => setConfirmOpen(true)}
                  >
                    Unload Pallet
                  </Button>
                </>
              )}
            </Stack>
          ) : (
            <Stack gap="sm">
              <Text size="sm" c="dimmed">
                Storage slot {location.code} is currently free and ready to receive one pallet.
              </Text>
              {canOperateStock && (
                <Button
                  color="green"
                  leftSection={<Plus size={16} />}
                  onClick={() => onRequestLoadAt(location.code)}
                >
                  Load Pallet into {location.code}
                </Button>
              )}
            </Stack>
          )}
        </Stack>
      </Card>

      <Modal
        opened={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={`Confirm Unload — ${location.code}`}
        centered
      >
        <Stack gap="md">
          <Text size="sm">
            Return pallet <strong>{pallet?.pallet_number}</strong> ({pallet?.item_name}, qty{' '}
            {pallet?.quantity}) from <strong>{location.code}</strong> to transfer point{' '}
            <strong>A1</strong> and remove it from warehouse stock?
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              color="red"
              loading={unloading}
              onClick={async () => {
                await onUnload(location.code);
                setConfirmOpen(false);
              }}
            >
              Confirm Unload
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
