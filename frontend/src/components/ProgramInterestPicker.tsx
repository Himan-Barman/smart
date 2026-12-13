import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, GraduationCap, Search } from 'lucide-react';
import type { AdmissionProgram } from '../api/admissions';

type Props = {
  programs: AdmissionProgram[];
  value: string;
  onChange: (id: string) => void;
  loading?: boolean;
};

export default function ProgramInterestPicker({ programs, value, onChange, loading = false }: Props) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const selected = programs.find((program) => program.id === value);
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    return programs.filter((program) =>
      `${program.program} ${program.department} ${program.code}`.toLowerCase().includes(term),
    );
  }, [programs, query]);
  const options = useMemo(
    () => [{ id: '', program: "I'm still exploring", department: 'No program selected' }, ...matches],
    [matches],
  );

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onFocus = (event: FocusEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('keydown', onEscape);
    };
  }, [open]);

  const choose = (id: string) => {
    onChange(id);
    setOpen(false);
    setQuery('');
    setHighlight(0);
    triggerRef.current?.focus();
  };

  return (
    <div className="campus-program-picker" ref={rootRef}>
      <span className="campus-program-picker__label" id={`${id}-label`}>Program of interest</span>
      <button
        ref={triggerRef}
        type="button"
        className={`campus-program-picker__trigger${open ? ' campus-program-picker__trigger--open' : ''}`}
        role="combobox"
        aria-labelledby={`${id}-label`}
        aria-controls={`${id}-list`}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => {
          setOpen((current) => !current);
          setQuery('');
          setHighlight(Math.max(0, options.findIndex((option) => option.id === value)));
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>{selected ? <><strong>{selected.program}</strong><small>{selected.department}</small></> : <strong>{loading ? 'Loading programs…' : "I'm still exploring"}</strong>}</span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      {open && (
        <div className="campus-program-picker__popup">
          <div className="campus-program-picker__search"><Search size={17} aria-hidden="true" /><input
            ref={searchRef}
            type="search"
            role="searchbox"
            aria-label="Search programs of interest"
            aria-controls={`${id}-list`}
            aria-activedescendant={`${id}-option-${highlight}`}
            placeholder="Search by program or department"
            value={query}
            onChange={(event) => {
              const nextQuery = event.target.value;
              const term = nextQuery.trim().toLowerCase();
              setQuery(nextQuery);
              setHighlight(term && programs.some((program) =>
                `${program.program} ${program.department} ${program.code}`.toLowerCase().includes(term),
              ) ? 1 : 0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                setHighlight((current) => (current + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
              } else if (event.key === 'Enter') {
                event.preventDefault();
                choose(options[highlight]?.id ?? '');
              }
            }}
          /></div>
          <div className="campus-program-picker__list" role="listbox" id={`${id}-list`} aria-label="Programs of interest">
            {options.map((option, index) => (
              <button
                key={option.id || 'exploring'}
                id={`${id}-option-${index}`}
                type="button"
                role="option"
                aria-selected={value === option.id}
                className={`campus-program-picker__option${highlight === index ? ' campus-program-picker__option--highlighted' : ''}`}
                onMouseEnter={() => setHighlight(index)}
                onClick={() => choose(option.id)}
              >
                <span className="campus-program-picker__option-icon"><GraduationCap size={17} /></span>
                <span><strong>{option.program}</strong><small>{option.department}</small></span>
                {value === option.id && <Check size={16} className="campus-program-picker__check" aria-hidden="true" />}
              </button>
            ))}
          </div>
          <p className="campus-program-picker__foot">{programs.length} {programs.length === 1 ? 'program' : 'programs'} in the campus directory</p>
        </div>
      )}
    </div>
  );
}
