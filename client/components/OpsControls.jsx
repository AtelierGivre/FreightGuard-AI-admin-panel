'use client';

import { Search, Download } from 'lucide-react';

/** Shared search, status and ownership filter row for admin list views. */
export function FilterBar({ search, onSearch, filters = [], onExport, exporting, children }) {
  return (
    <div className="filter-bar">
      <div className="filter-bar-input">
        <Search size={15} aria-hidden="true" />
        <input
          className="form-control"
          placeholder="Search records..."
          aria-label="Search records"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
      </div>
      {filters.map((filter) => (
        <select
          key={filter.key}
          className="form-control filter-select"
          aria-label={filter.label}
          value={filter.value}
          onChange={(event) => filter.onChange(event.target.value)}
        >
          <option value="">{filter.label}</option>
          {filter.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ))}
      {children}
      {onExport && (
        <button className="btn btn-outline btn-sm" onClick={onExport} disabled={exporting}>
          <Download size={13} /> {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      )}
    </div>
  );
}

/** Owner dropdown used in admin tables and attention lists. */
export function AssignmentSelect({ value, staff, onChange, disabled }) {
  return (
    <select
      className="form-control form-control-compact"
      value={value || ''}
      disabled={disabled}
      aria-label="Assign owner"
      onChange={(event) => onChange(event.target.value || null)}
    >
      <option value="">Unassigned</option>
      {(staff || []).map((person) => (
        <option key={person._id} value={person._id}>
          {person.name}
        </option>
      ))}
    </select>
  );
}

/** SLA status indicator. */
export function SlaPill({ sla }) {
  const state = sla?.state || 'on_track';
  const label = state === 'overdue' ? 'Overdue' : state === 'due_soon' ? 'Due soon' : 'On track';
  return (
    <span
      className={`pill ${state === 'overdue' ? 'red' : state === 'due_soon' ? 'amber' : 'green'}`}
    >
      {label}
    </span>
  );
}
