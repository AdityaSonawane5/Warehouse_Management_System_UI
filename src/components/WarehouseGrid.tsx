import React from 'react';
import { ArrowLeftRight, CheckCircle2, Package } from 'lucide-react';
import type { WarehouseLocation } from '../types';

const COLUMNS = ['A', 'B', 'C', 'D', 'E'] as const;
const ROWS = [1, 2, 3, 4, 5] as const;

interface WarehouseGridProps {
  locations: WarehouseLocation[];
  selectedCode: string | null;
  onSelect: (location: WarehouseLocation) => void;
}

export function WarehouseGrid({
  locations,
  selectedCode,
  onSelect,
}: WarehouseGridProps) {
  const byCode = new Map(locations.map((loc) => [loc.code, loc]));

  return (
    <div className="wms-grid-wrapper">
      <div className="wms-grid-board" role="grid" aria-label="Warehouse 5 by 5 floor map">
        <div aria-hidden="true" />
        {COLUMNS.map((col) => (
          <div key={col} className="wms-grid-col-header">
            {col}
          </div>
        ))}

        {ROWS.map((row) => (
          <React.Fragment key={row}>
            <div className="wms-grid-row-header">{row}</div>
            {COLUMNS.map((col) => {
              const code = `${col}${row}`;
              const loc = byCode.get(code);
              if (!loc) return <div key={code} />;

              const isTransfer = loc.location_type === 'transfer';
              const isOccupied = !isTransfer && loc.is_occupied;
              const isSelected = selectedCode === loc.code;

              const stateClass = isTransfer
                ? 'wms-cell--transfer'
                : isOccupied
                ? 'wms-cell--occupied'
                : 'wms-cell--free';

              const stateLabel = isTransfer
                ? 'TRANSFER'
                : isOccupied
                ? 'OCCUPIED'
                : 'FREE';

              const ariaLabel = isTransfer
                ? `Location ${loc.code}, Transfer Point`
                : isOccupied
                ? `Location ${loc.code}, Occupied, Pallet ${loc.pallet?.pallet_number ?? ''}`
                : `Location ${loc.code}, Free storage`;

              return (
                <button
                  key={loc.code}
                  type="button"
                  data-location={loc.code}
                  data-location-state={stateLabel.toLowerCase()}
                  aria-label={ariaLabel}
                  aria-pressed={isSelected}
                  onClick={() => onSelect(loc)}
                  className={`wms-cell ${stateClass} ${isSelected ? 'wms-cell--selected' : ''}`}
                >
                  <div className="wms-cell-top">
                    <span className="wms-cell-code">{loc.code}</span>
                    {isTransfer ? (
                      <ArrowLeftRight size={14} aria-hidden="true" />
                    ) : isOccupied ? (
                      <Package size={14} aria-hidden="true" />
                    ) : (
                      <CheckCircle2 size={14} aria-hidden="true" />
                    )}
                  </div>

                  <div>
                    <div className="wms-cell-badge">{stateLabel}</div>
                    <div className="wms-cell-sub">
                      {isTransfer
                        ? 'I/O Gate'
                        : isOccupied
                        ? loc.pallet?.pallet_number
                        : 'Available'}
                    </div>
                  </div>
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
