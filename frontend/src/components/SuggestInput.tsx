import React, { useState, useMemo, useRef, useEffect, useCallback, useId } from 'react';
import { ChevronDown } from 'lucide-react';

export interface SuggestOption {
  id: string;
  label: string;
  sub?: string;
  badge?: string;
  badgeColor?: string;
  badgeBg?: string;
  meta?: string;
}

interface SuggestInputProps {
  options: SuggestOption[];
  value: string;
  onSelect: (opt: SuggestOption) => void;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  emptyText?: string;
  hintLabel?: string;
  inputId?: string;
}

const SuggestInput: React.FC<SuggestInputProps> = ({
  options, value, onSelect, onChange,
  placeholder = 'Search…', disabled, emptyText = 'No options available',
  hintLabel = 'options', inputId,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = useMemo(() => {
    if (!query || query === value) return options;
    const q = query.toLowerCase();
    return options.filter(o =>
      o.label.toLowerCase().includes(q) ||
      (o.sub && o.sub.toLowerCase().includes(q)) ||
      (o.meta && o.meta.toLowerCase().includes(q))
    );
  }, [options, query]);

  const handleSelect = useCallback((opt: SuggestOption) => {
    onSelect(opt);
    setQuery('');
    setOpen(false);
    setActiveIndex(-1);
  }, [onSelect]);

  const handleFocus = () => {
    setOpen(true);
    setQuery(value);
    setActiveIndex(-1);
    inputRef.current?.select();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setQuery(v);
    onChange(v);
    setActiveIndex(-1);
    if (!open) setOpen(true);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (filtered.length > 0) {
        setActiveIndex((current) => event.key === 'ArrowDown'
          ? (current + 1) % filtered.length
          : (current <= 0 ? filtered.length - 1 : current - 1));
      }
    }
    if (event.key === 'Enter' && open && filtered.length > 0) {
      event.preventDefault();
      handleSelect(filtered[activeIndex >= 0 ? activeIndex : 0]);
    }
  };

  return (
    <div className="sm__autocomplete" ref={wrapRef}>
      <div className={`sm__input-wrap ${open ? 'sm__input-wrap--focused' : ''}`}>
        <input
          id={inputId}
          ref={inputRef}
          value={open ? query : value}
          onFocus={handleFocus}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && !disabled}
          aria-controls={listId}
          aria-activedescendant={open && activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined}
        />
        {options.length > 0 && !disabled && (
          <button type="button" className="sm__autocomplete-toggle"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => { setOpen(!open); if (!open) inputRef.current?.focus(); }}
            aria-label={open ? 'Close department options' : 'Show department options'}>
            <ChevronDown size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {open && !disabled && (
        <div className="sm__dropdown" id={listId} role="listbox" aria-label={hintLabel}>
          {options.length === 0 ? (
            <div className="sm__dropdown-empty"><span>{emptyText}</span></div>
          ) : filtered.length === 0 ? (
            <div className="sm__dropdown-empty"><span>No match for "{query}"</span></div>
          ) : (
            <>
              <div className="sm__dropdown-hint">
                {filtered.length} {hintLabel}
              </div>
              <div className="sm__dropdown-list">
                {filtered.map((opt, index) => (
                  <button key={opt.id} id={`${listId}-option-${index}`} type="button"
                    role="option" aria-selected={value === opt.label} tabIndex={-1}
                    className={`sm__dropdown-item ${value === opt.label ? 'sm__dropdown-item--selected' : ''} ${activeIndex === index ? 'sm__dropdown-item--active' : ''}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => handleSelect(opt)}>
                    <div className="sm__dropdown-item-main">
                      <span className="sm__dropdown-item-name">{opt.label}</span>
                      {opt.sub && (
                        <div className="sm__dropdown-item-meta">
                          <code>{opt.sub}</code>
                          {opt.meta && <span className="sm__dropdown-item-credits">{opt.meta}</span>}
                        </div>
                      )}
                    </div>
                    {opt.badge && (
                      <span className="sm__dropdown-item-type"
                        style={{ background: opt.badgeBg || 'var(--color-primary-light)', color: opt.badgeColor || 'var(--color-primary)' }}>
                        {opt.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default SuggestInput;
