import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Check, X, Filter } from 'lucide-react';

/**
 * Reusable multi-select dropdown supporting string options or { value, label, icon } objects.
 */
export const MultiSelectDropdown = ({
  options = [],
  selectedValues = [],
  onChange,
  disabled = false,
  minimal = false,
  allLabel = 'All',
  pluralLabel = 'Items',
  headerTitle = 'Filter Options',
  searchPlaceholder = 'Search...',
  searchable = true,
  emptyMessage = 'No options found',
  menuAlign = 'start',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'string' ? { value: opt, label: opt } : opt
      ),
    [options]
  );

  const labelByValue = useMemo(() => {
    const map = new Map();
    normalizedOptions.forEach((opt) => map.set(opt.value, opt.label));
    return map;
  }, [normalizedOptions]);

  const filteredOptions = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return normalizedOptions;
    return normalizedOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(query) ||
        opt.value.toLowerCase().includes(query)
    );
  }, [normalizedOptions, searchTerm]);

  const isAllSelected =
    normalizedOptions.length > 0 &&
    selectedValues.length === normalizedOptions.length;

  const handleToggle = (value) => {
    if (selectedValues.includes(value)) {
      onChange(selectedValues.filter((v) => v !== value));
    } else {
      onChange([...selectedValues, value]);
    }
  };

  const handleSelectAll = () => {
    onChange(normalizedOptions.map((opt) => opt.value));
  };

  const handleClearAll = () => {
    onChange([]);
  };

  const getDisplayText = () => {
    if (selectedValues.length === 0 || isAllSelected) {
      return allLabel;
    }
    if (selectedValues.length === 1) {
      return labelByValue.get(selectedValues[0]) || selectedValues[0];
    }
    return `${selectedValues.length} ${pluralLabel} Selected`;
  };

  const alignClass = menuAlign === 'end' ? 'end-0' : 'start-0';

  return (
    <div
      className="position-relative w-100"
      ref={dropdownRef}
      style={{ minWidth: minimal ? undefined : '220px' }}
    >
      {/* Dropdown Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`btn btn-outline-secondary bg-white text-dark d-flex align-items-center justify-content-between gap-2 w-100 border px-3 ${
          minimal ? 'py-2' : 'btn-sm shadow-sm py-2'
        }`}
        style={{ borderRadius: '8px', height: minimal ? '42px' : undefined }}
      >
        <div className="d-flex align-items-center gap-2 overflow-hidden text-truncate">
          {!minimal && <Filter size={15} className="text-primary flex-shrink-0" />}
          <span className={`${minimal ? 'fw-normal' : 'fw-semibold small'} text-truncate`}>
            {getDisplayText()}
          </span>
        </div>
        <ChevronDown
          size={15}
          className={`text-muted flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown Menu Panel */}
      {isOpen && (
        <div
          className={`position-absolute ${alignClass} mt-1 bg-white border rounded-3 shadow-lg p-2 z-3`}
          style={{
            width: '290px',
            maxWidth: 'calc(100vw - 2rem)',
            maxHeight: '380px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Header Action Buttons */}
          <div className="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom">
            <span className="small fw-bold text-secondary">{headerTitle}</span>
            <div className="d-flex gap-1">
              <button
                type="button"
                onClick={handleSelectAll}
                className="btn btn-link btn-sm p-0 text-decoration-none small fw-semibold text-primary"
                style={{ fontSize: '0.75rem' }}
              >
                Select All
              </button>
              <span className="text-muted small">|</span>
              <button
                type="button"
                onClick={handleClearAll}
                className="btn btn-link btn-sm p-0 text-decoration-none small text-danger"
                style={{ fontSize: '0.75rem' }}
              >
                Clear
              </button>
            </div>
          </div>

          {/* Optional Search Box */}
          {searchable && (
            <div className="mb-2">
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-control form-control-sm"
                style={{ fontSize: '0.8rem' }}
                autoFocus
              />
            </div>
          )}

          {/* Selected Badges Preview */}
          {selectedValues.length > 0 && !isAllSelected && (
            <div
              className="d-flex flex-wrap gap-1 mb-2 pb-2 border-bottom overflow-y-auto"
              style={{ maxHeight: '64px' }}
            >
              {selectedValues.map((val) => (
                <span
                  key={val}
                  className="badge bg-primary-subtle text-primary border border-primary-subtle d-flex align-items-center gap-1 small"
                  style={{ fontSize: '0.7rem' }}
                >
                  {labelByValue.get(val) || val}
                  <X
                    size={11}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggle(val);
                    }}
                  />
                </span>
              ))}
            </div>
          )}

          {/* Checkbox Options List */}
          <div
            className="overflow-y-auto flex-grow-1 d-flex flex-column gap-1"
            style={{ maxHeight: '230px' }}
          >
            {filteredOptions.length === 0 ? (
              <div className="text-muted small text-center py-2">{emptyMessage}</div>
            ) : (
              filteredOptions.map((opt) => {
                const checked = selectedValues.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    className={`d-flex align-items-center justify-content-between p-2 rounded small cursor-pointer mb-0 ${
                      checked ? 'bg-primary-subtle text-primary fw-semibold' : 'text-dark hover-bg-light'
                    }`}
                    style={{ cursor: 'pointer', transition: 'background-color 0.15s ease' }}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggle(opt.value)}
                        className="form-check-input mt-0"
                        style={{ cursor: 'pointer' }}
                      />
                      {opt.icon && <span className="d-inline-flex align-items-center">{opt.icon}</span>}
                      <span>{opt.label}</span>
                    </div>
                    {checked && <Check size={14} className="text-primary flex-shrink-0" />}
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiSelectDropdown;
