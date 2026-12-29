import React from 'react';
import { Search } from 'lucide-react';

export default function SearchBar({ value, onChange, placeholder = 'Search...', ariaLabel }) {
  return (
    <div className="search-wrap">
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        className="form-control search-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
      />
    </div>
  );
}
