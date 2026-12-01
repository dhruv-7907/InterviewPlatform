import React from 'react';
import MultiSelectDropdown from './MultiSelectDropdown';

export const MultiSelectCategoryDropdown = ({
  categories = [],
  selectedCategories = [],
  onChange,
  disabled = false,
  minimal = false,
}) => {
  const availableCategories = categories.filter((c) => c !== 'All Categories');

  return (
    <MultiSelectDropdown
      options={availableCategories}
      selectedValues={selectedCategories}
      onChange={onChange}
      disabled={disabled}
      minimal={minimal}
      allLabel={minimal ? 'All categories' : 'All Categories'}
      pluralLabel="Categories"
      headerTitle="Filter Categories"
      searchPlaceholder="Search category..."
      searchable
      emptyMessage="No categories found"
    />
  );
};

export default MultiSelectCategoryDropdown;
