import React from 'react';
import { Search, Filter, ShieldCheck, AlertTriangle, X } from 'lucide-react';
import CustomSelect from './CustomSelect';

export default function FindingsFilterBar({
  category, setCategory,
  severity, setSeverity,
  search, setSearch,
  searchInputRef
}) {
  const categoryOptions = [
    { value: '', label: 'All Categories' },
    { value: 'SECURITY', label: 'Security' },
    { value: 'QUALITY', label: 'Code Quality' },
    { value: 'OPERATIONS', label: 'Operations' }
  ];

  const severityOptions = [
    { value: '', label: 'All Severities' },
    { value: 'CRITICAL', label: 'Critical Severity', dotColor: 'bg-rose-500' },
    { value: 'HIGH', label: 'High Severity', dotColor: 'bg-orange-500' },
    { value: 'MEDIUM', label: 'Medium Severity', dotColor: 'bg-amber-400' },
    { value: 'LOW', label: 'Low Severity', dotColor: 'bg-blue-400' }
  ];

  return (
    <div className="cdx-glass-card rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row gap-3 sm:gap-4 items-stretch md:items-center justify-between shadow-xl relative z-30">
      {/* Search Input */}
      <div className="relative w-full md:w-72 lg:w-80 flex-1">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={searchInputRef}
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && search) setSearch('');
          }}
          placeholder="Filter by title, file, rule ID... (/)" aria-label="Filter by title, file, or rule ID"
          className="w-full pl-10 pr-9 py-2 sm:py-2.5 bg-[var(--bg-recessed)] border border-[var(--border-subtle)] rounded-xl text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/30 transition-all font-medium"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-0.5"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Category & Severity Custom Dropdowns (Clean 2-column grid on mobile, inline flex on desktop) */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3 w-full md:w-auto shrink-0">
        <CustomSelect
          label="Category"
          value={category}
          onChange={setCategory}
          options={categoryOptions}
          icon={Filter}
          align="left"
        />

        <CustomSelect
          label="Severity"
          value={severity}
          onChange={setSeverity}
          options={severityOptions}
          icon={AlertTriangle}
          align="right"
        />

        {(category || severity || search) && (
          <button
            type="button"
            onClick={() => { setCategory(''); setSeverity(''); setSearch(''); }}
            className="col-span-2 sm:col-span-1 px-3 py-1.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-500/10 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-blue-500/30 active:scale-95 shadow-sm"
            title="Clear all active filters"
          >
            <X className="w-3 h-3" />
            <span>Reset ({[category, severity, search].filter(Boolean).length})</span>
          </button>
        )}
      </div>
    </div>
  );
}
