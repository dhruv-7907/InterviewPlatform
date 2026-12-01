import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, X, Filter } from 'lucide-react';

export const MultiSelectCategoryDropdown = ({
  categories = [],
  selectedCategories = [],
  onChange,
  disabled = false,
  minimal = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const availableCategories = categories.filter((c) => c !== 'All Categories');

  const filteredCategories = availableCategories.filter((cat) =>
    cat.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isAllSelected =
    availableCategories.length > 0 &&
    selectedCategories.length === availableCategories.length;

  const handleToggleCategory = (category) => {
    if (selectedCategories.includes(category)) {
      onChange(selectedCategories.filter((c) => c !== category));
    } else {
      onChange([...selectedCategories, category]);
    }
  };

  const handleSelectAll = () => {
    onChange([...availableCategories]);
  };

  const handleClearAll = () => {
    onChange([]);
  };

  const getDisplayText = () => {
    if (selectedCategories.length === 0 || isAllSelected) {
      return minimal ? 'All categories' : 'All Categories';
    }
    if (selectedCategories.length === 1) {
      return selectedCategories[0];
    }
    return `${selectedCategories.length} Categories Selected`;
  };

  return (
    <div className="position-relative w-100" ref={dropdownRef} style={{ minWidth: minimal ? undefined : '220px' }}>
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
          <span className={`${minimal ? 'fw-normal' : 'fw-semibold small'} text-truncate`}>{getDisplayText()}</span>
        </div>
        <ChevronDown
          size={15}
          className={`text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown Menu Panel */}
      {isOpen && (
        <div
          className="position-absolute start-0 mt-1 bg-white border rounded-3 shadow-lg p-2 z-3"
          style={{ width: '310px', maxHeight: '380px', display: 'flex', flexDirection: 'column' }}
        >
          {/* Header Action Buttons */}
          <div className="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom">
            <span className="small fw-bold text-secondary">Filter Categories</span>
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

          {/* Search box inside dropdown */}
          <div className="mb-2">
            <input
              type="text"
              placeholder="Search category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-control form-control-sm"
              style={{ fontSize: '0.8rem' }}
              autoFocus
            />
          </div>

          {/* Selected badges preview */}
          {selectedCategories.length > 0 && !isAllSelected && (
            <div className="d-flex flex-wrap gap-1 mb-2 pb-2 border-bottom overflow-y-auto" style={{ maxHeight: '60px' }}>
              {selectedCategories.map((cat) => (
                <span
                  key={cat}
                  className="badge bg-primary-subtle text-primary border border-primary-subtle d-flex align-items-center gap-1 small"
                  style={{ fontSize: '0.7rem' }}
                >
                  {cat}
                  <X
                    size={11}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleCategory(cat);
                    }}
                  />
                </span>
              ))}
            </div>
          )}

          {/* Checkbox Options List */}
          <div className="overflow-y-auto flex-grow-1 d-flex flex-column gap-1" style={{ maxHeight: '220px' }}>
            {filteredCategories.length === 0 ? (
              <div className="text-muted small text-center py-2">No categories found</div>
            ) : (
              filteredCategories.map((cat) => {
                const checked = selectedCategories.includes(cat);
                return (
                  <label
                    key={cat}
                    className={`d-flex align-items-center justify-content-between p-2 rounded small cursor-pointer mb-0 ${
                      checked ? 'bg-primary-subtle text-primary fw-semibold' : 'text-dark hover-bg-light'
                    }`}
                    style={{ cursor: 'pointer', transition: 'background-color 0.15s ease' }}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleCategory(cat)}
                        className="form-check-input mt-0"
                        style={{ cursor: 'pointer' }}
                      />
                      <span>{cat}</span>
                    </div>
                    {checked && <Check size={14} className="text-primary" />}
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

export default MultiSelectCategoryDropdown;
