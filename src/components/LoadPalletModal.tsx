import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Group,
  Modal,
  NumberInput,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { AlertCircle } from 'lucide-react';
import type { WarehouseLocation } from '../types';

interface LoadPalletModalProps {
  opened: boolean;
  onClose: () => void;
  freeLocations: WarehouseLocation[];
  initialLocation: string | null;
  submitting: boolean;
  error: string | null;
  onSubmit: (payload: {
    pallet_number: string;
    barcode: string;
    item_name: string;
    quantity: number;
    destination_location: string;
  }) => Promise<void>;
}

export function LoadPalletModal({
  opened,
  onClose,
  freeLocations,
  initialLocation,
  submitting,
  error,
  onSubmit,
}: LoadPalletModalProps) {
  const [palletNumber, setPalletNumber] = useState('');
  const [barcode, setBarcode] = useState('');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState<number | string>(1);
  const [destination, setDestination] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (opened) {
      setLocalError(null);
      const defaultLoc =
        initialLocation && freeLocations.some((l) => l.code === initialLocation)
          ? initialLocation
          : freeLocations[0]?.code ?? null;
      setDestination(defaultLoc);
    }
  }, [opened, initialLocation, freeLocations]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const qtyNum = Number(quantity);

    if (!palletNumber.trim()) {
      setLocalError('Pallet number is required.');
      return;
    }
    if (!barcode.trim()) {
      setLocalError('Barcode is required.');
      return;
    }
    if (!itemName.trim()) {
      setLocalError('Item/product name is required.');
      return;
    }
    if (!Number.isInteger(qtyNum) || qtyNum < 1) {
      setLocalError('Quantity must be a positive whole number.');
      return;
    }
    if (!destination) {
      setLocalError('Please select a free destination storage location.');
      return;
    }

    await onSubmit({
      pallet_number: palletNumber.trim(),
      barcode: barcode.trim(),
      item_name: itemName.trim(),
      quantity: qtyNum,
      destination_location: destination,
    });

    setPalletNumber('');
    setBarcode('');
    setItemName('');
    setQuantity(1);
  };

  const options = freeLocations.map((loc) => ({
    value: loc.code,
    label: loc.code,
  }));

  const displayError = localError || error;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Load Pallet via A1 Transfer Point"
      centered
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="sm">
          <Text size="xs" c="dimmed">
            Submitting palletizes the load at transfer gate <strong>A1</strong> and
            transfers it immediately via shuttle to the chosen storage slot.
          </Text>

          {displayError && (
            <Alert color="red" icon={<AlertCircle size={16} />} variant="light">
              {displayError}
            </Alert>
          )}

          <TextInput
            label="Pallet number"
            placeholder="e.g. PLT-2040"
            value={palletNumber}
            onChange={(e) => setPalletNumber(e.currentTarget.value)}
            required
          />

          <TextInput
            label="Barcode"
            placeholder="e.g. BC-77881122"
            value={barcode}
            onChange={(e) => setBarcode(e.currentTarget.value)}
            required
          />

          <TextInput
            label="Item / product name"
            placeholder="e.g. Stainless Fasteners M8"
            value={itemName}
            onChange={(e) => setItemName(e.currentTarget.value)}
            required
          />

          <NumberInput
            label="Quantity"
            min={1}
            step={1}
            allowDecimal={false}
            value={quantity}
            onChange={setQuantity}
            required
          />

          <Select
            label="Destination storage location"
            placeholder={options.length ? 'Select free slot' : 'Warehouse full'}
            data={options}
            value={destination}
            onChange={setDestination}
            searchable
            disabled={options.length === 0}
            required
          />

          <Group justify="flex-end" mt="xs">
            <Button variant="default" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={submitting}
              disabled={options.length === 0}
            >
              Confirm Load
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
