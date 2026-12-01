import React from 'react';
import { Search, Filter, X } from 'lucide-react';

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
      return '🔥 Interview ma puchay';
    case 'Regular':
      return 'Regular';
    case 'NotPracticed':
      return 'Not Practiced';
    case 'Practiced':
      return 'Practiced';
    case 'InProgress':
      return 'In Progress';
    case 'NeedsRevision':
      return 'Needs Revision';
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

  return (
    <div className="card shadow-sm border-0 p-3 bg-white mb-4">
      <div className="row g-2 align-items-center">
        {/* Search Input */}
        <div className="col-12 col-md-4">
          <div className="input-group input-group-sm">
            <span className="input-group-text bg-light border-end-0">
              <Search size={15} className="text-muted" />
            </span>
            <input
              type="text"
              className="form-control border-start-0"
              placeholder="Search question, keyword, or tag..."
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
            />
            {filters.search && (
              <button
                className="btn btn-outline-secondary"
                type="button"
                onClick={() => onFilterChange('search', '')}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Category Dropdown */}
        <div className="col-6 col-md-2">
          <select
            className="form-select form-select-sm"
            value={filters.category}
            onChange={(e) => onFilterChange('category', e.target.value)}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>

        {/* Difficulty Dropdown */}
        <div className="col-6 col-md-2">
          <select
            className="form-select form-select-sm"
            value={filters.difficulty}
            onChange={(e) => onFilterChange('difficulty', e.target.value)}
          >
            {DIFFICULTIES.map((diff) => (
              <option key={diff} value={diff}>
                {diff === 'All' ? 'All Difficulties' : diff}
              </option>
            ))}
          </select>
        </div>

        {/* Practice Status Dropdown */}
        <div className="col-6 col-md-2">
          <select
            className="form-select form-select-sm"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
          >
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st === 'All' ? 'All Statuses' : getStatusLabel(st)}
              </option>
            ))}
          </select>
        </div>

        {/* Type Dropdown */}
        <div className="col-6 col-md-2 d-flex gap-2">
          <select
            className="form-select form-select-sm"
            value={filters.type}
            onChange={(e) => onFilterChange('type', e.target.value)}
          >
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'All' ? 'All Types' : t}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              onClick={onReset}
              className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1"
              title="Reset all filters"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
export default QuestionFilters;
