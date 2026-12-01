import React from 'react';
import { X } from 'lucide-react';

export const CATEGORIES = [
  'All',
  'CSharp',
  'OOPs',
  'ASPNETCore',
  'WebAPI',
  'SQLServer',
  'EntityFrameworkCore',
  'LINQ',
  'ReactJS',
  'JavaScript',
  'HTMLCSS',
  'Authentication',
  'JWT',
  'RealWorldScenarios',
  'HRCommunication',
];

export const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'];
export const STATUSES = [
  'All',
  'InterviewMaPuchay',
  'Regular',
  'NotPracticed',
  'Practiced',
  'InProgress',
  'NeedsRevision',
];
export const TYPES = ['All', 'Theory', 'Practical'];

export const getStatusLabel = (st) => {
  switch (st) {
    case 'InterviewMaPuchay':
      return 'Frequently asked';
    case 'Regular':
      return 'Regular';
    case 'NotPracticed':
      return 'Not practiced';
    case 'Practiced':
      return 'Practiced';
    case 'InProgress':
      return 'In progress';
    case 'NeedsRevision':
      return 'Needs revision';
    default:
      return st;
  }
};

export const QuestionFilters = ({ filters, onFilterChange, onReset }) => {
  const hasActiveFilters =
    filters.search ||
    filters.category !== 'All' ||
    filters.difficulty !== 'All' ||
    filters.status !== 'All' ||
    filters.type !== 'All';

  const inputStyle = {
    height: '40px',
    borderRadius: '10px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontSize: '14px',
  };

  return (
    <div className="mb-4">
      <div className="row g-2 align-items-center">
        {/* Search Input */}
        <div className="col-12 col-md-5 col-lg-5">
          <div className="position-relative">
            <input
              type="text"
              className="form-control px-3"
              style={inputStyle}
              placeholder="Search question, keyword or tag..."
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
            />
            {filters.search && (
              <button
                className="btn btn-link position-absolute top-50 end-0 translate-middle-y text-muted p-2"
                type="button"
                onClick={() => onFilterChange('search', '')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Category Dropdown */}
        <div className="col-6 col-md-2 col-lg">
          <select
            className="form-select px-3"
            style={inputStyle}
            value={filters.category}
            onChange={(e) => onFilterChange('category', e.target.value)}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All categories' : cat}
              </option>
            ))}
          </select>
        </div>

        {/* Difficulty Dropdown */}
        <div className="col-6 col-md-2 col-lg">
          <select
            className="form-select px-3"
            style={inputStyle}
            value={filters.difficulty}
            onChange={(e) => onFilterChange('difficulty', e.target.value)}
          >
            {DIFFICULTIES.map((diff) => (
              <option key={diff} value={diff}>
                {diff === 'All' ? 'All difficulties' : diff}
              </option>
            ))}
          </select>
        </div>

        {/* Practice Status Dropdown */}
        <div className="col-12 col-md-3 col-lg d-flex align-items-center gap-2">
          <select
            className="form-select px-3"
            style={inputStyle}
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
          >
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st === 'All' ? 'All statuses' : getStatusLabel(st)}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="btn bg-white d-flex align-items-center justify-content-center flex-shrink-0"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                color: '#64748b',
              }}
              title="Reset all filters"
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
export default QuestionFilters;
