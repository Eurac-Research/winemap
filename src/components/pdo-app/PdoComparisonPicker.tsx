"use client";

import { Select } from "antd";

export function PdoComparisonPicker({
  options,
  onSelect,
  label,
}: {
  options: { value: string; label: string }[];
  onSelect: (id: string) => void;
  label: string;
}) {
  return (
    <div>
      <p className="mb-2 text-sm">{label}</p>
      <Select
        showSearch
        optionFilterProp="label"
        aria-label={label}
        placeholder="Search PDO name, country or ID"
        options={options}
        onChange={onSelect}
        value={undefined}
        style={{ width: "100%" }}
      />
      <p className="mt-2 text-sm">Or click a region on the map.</p>
    </div>
  );
}
