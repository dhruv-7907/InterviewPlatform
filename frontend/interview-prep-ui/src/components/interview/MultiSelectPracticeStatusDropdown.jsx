import React from 'react';
import { Flame } from 'lucide-react';
import MultiSelectDropdown from './MultiSelectDropdown';

export const PRACTICE_STATUS_OPTIONS = [
  {
    value: 'InterviewMaPuchay',
    label: 'Frequently asked',
    icon: <Flame size={14} className="text-warning" />,
  },
  { value: 'Regular', label: 'Regular' },
  { value: 'NotPracticed', label: 'Not practiced' },
  { value: 'InProgress', label: 'In progress' },
  { value: 'Practiced', label: 'Practiced' },
  { value: 'NeedsRevision', label: 'Needs revision' },
];

export const MultiSelectPracticeStatusDropdown = ({
  selectedStatuses = [],
  onChange,
  disabled = false,
  minimal = false,
}) => {
  return (
    <MultiSelectDropdown
      options={PRACTICE_STATUS_OPTIONS}
      selectedValues={selectedStatuses}
      onChange={onChange}
      disabled={disabled}
      minimal={minimal}
      allLabel="All statuses"
      pluralLabel="Statuses"
      headerTitle="Filter Practice Status"
      searchable={false}
      menuAlign="end"
    />
  );
};

export default MultiSelectPracticeStatusDropdown;
