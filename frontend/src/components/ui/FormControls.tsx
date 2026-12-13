import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
}) => (
  <div className="ui-field">
    <label className="ui-field__label" htmlFor={htmlFor}>
      <span>{label}</span>
      {required ? <span className="ui-field__required" aria-hidden="true">*</span> : null}
    </label>
    {children}
    {error ? (
      <span className="ui-field__error" role="alert">
        {error}
      </span>
    ) : hint ? (
      <span className="ui-field__hint">{hint}</span>
    ) : null}
  </div>
);

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  hint,
  leftIcon,
  id,
  required,
  className = '',
  ...props
}) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  const control = (
    <div className="ui-input-box">
      {leftIcon ? <span className="ui-input-icon" aria-hidden="true">{leftIcon}</span> : null}
      <input
        id={inputId}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        className={`ui-input ${leftIcon ? 'ui-input--with-icon' : ''} ${className}`}
        {...props}
      />
    </div>
  );

  if (!label) return control;
  return (
    <FormField label={label} htmlFor={inputId} required={required} hint={hint} error={error}>
      {control}
    </FormField>
  );
};

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  options?: SelectOption[];
  placeholder?: string;
  size?: 'sm' | 'md';
}

const extractOptionsFromChildren = (children: React.ReactNode): SelectOption[] => {
  const list: SelectOption[] = [];
  const visit = (node: React.ReactNode) => {
    React.Children.forEach(node, (child) => {
      if (!React.isValidElement(child)) return;
      if (child.type === React.Fragment) {
        visit((child.props as { children?: React.ReactNode }).children);
        return;
      }
      if (child.type === 'option') {
        const optProps = child.props as React.OptionHTMLAttributes<HTMLOptionElement>;
        const text = React.Children.toArray(optProps.children)
          .map((part) => (typeof part === 'string' || typeof part === 'number' ? String(part) : ''))
          .join('')
          .trim();
        const val = optProps.value !== undefined ? String(optProps.value) : text;
        list.push({
          value: val,
          label: text || val,
          disabled: Boolean(optProps.disabled),
        });
      }
    });
  };
  visit(children);
  return list;
};

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  hint,
  leftIcon,
  options: optionsProp,
  placeholder = 'Select an option...',
  size = 'md',
  id,
  name,
  value: controlledValue,
  defaultValue,
  onChange,
  disabled = false,
  required,
  className = '',
  children,
  'aria-label': ariaLabel,
}) => {
  const autoId = useId();
  const selectId = id ?? autoId;
  const listboxId = `${selectId}-listbox`;

  const options = useMemo(
    () => (optionsProp && optionsProp.length > 0 ? optionsProp : extractOptionsFromChildren(children)),
    [optionsProp, children],
  );

  const [internalValue, setInternalValue] = useState<string>(
    defaultValue !== undefined ? String(defaultValue) : (options[0]?.value ?? ''),
  );
  const isControlled = controlledValue !== undefined;
  const currentValue = isControlled ? String(controlledValue) : internalValue;

  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === currentValue);
  const displayLabel = selectedOption?.label ?? (currentValue || placeholder);
  const isPlaceholder = !selectedOption || selectedOption.value === '';

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const estimatedHeight = Math.min(options.length * 40 + 12, 320);
    const spaceBelow = Math.max(0, window.innerHeight - rect.bottom - 12);
    const spaceAbove = Math.max(0, rect.top - 12);
    const openAbove = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    const available = openAbove ? spaceAbove : spaceBelow;
    const width = Math.min(Math.max(rect.width, 160), window.innerWidth - 16);

    setMenuStyle({
      position: 'fixed',
      left: `${Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))}px`,
      width: `${width}px`,
      top: openAbove ? undefined : `${rect.bottom + 6}px`,
      bottom: openAbove ? `${window.innerHeight - rect.top + 6}px` : undefined,
      maxHeight: `${Math.min(320, available)}px`,
      zIndex: 10050,
    });
  }, [options.length]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const activeIdx = options.findIndex((opt) => opt.value === currentValue && !opt.disabled);
    setHighlightedIdx(activeIdx >= 0 ? activeIdx : options.findIndex((opt) => !opt.disabled));

    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleRelayout = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('resize', handleRelayout);
    window.addEventListener('scroll', handleRelayout, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('resize', handleRelayout);
      window.removeEventListener('scroll', handleRelayout, true);
    };
  }, [open, options, currentValue, updatePosition]);

  useEffect(() => {
    if (!open || !menuStyle.maxHeight) return;
    const menu = menuRef.current;
    const selected = menu?.querySelector<HTMLElement>('.ui-dropdown__option--selected');
    if (menu && selected) {
      menu.scrollTop = Math.max(0, selected.offsetTop - menu.clientHeight / 2 + selected.clientHeight / 2);
    }
  }, [open, menuStyle.maxHeight]);

  useEffect(() => {
    if (!open || highlightedIdx < 0 || !menuStyle.maxHeight) return;
    const menu = menuRef.current;
    const option = menu?.querySelectorAll<HTMLElement>('.ui-dropdown__option')[highlightedIdx];
    if (!menu || !option) return;
    if (option.offsetTop < menu.scrollTop) menu.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > menu.scrollTop + menu.clientHeight) {
      menu.scrollTop = option.offsetTop + option.offsetHeight - menu.clientHeight;
    }
  }, [open, highlightedIdx, menuStyle.maxHeight]);

  const commitValue = (nextVal: string) => {
    if (!isControlled) setInternalValue(nextVal);
    onChange?.({
      target: { value: nextVal, name: name ?? '' },
      currentTarget: { value: nextVal, name: name ?? '' },
    } as React.ChangeEvent<HTMLSelectElement>);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const moveHighlight = (delta: 1 | -1) => {
    if (options.length === 0) return;
    let next = highlightedIdx;
    for (let i = 0; i < options.length; i++) {
      next = (next + delta + options.length) % options.length;
      if (!options[next]?.disabled) {
        setHighlightedIdx(next);
        break;
      }
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) setOpen(true);
      else moveHighlight(1);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) setOpen(true);
      else moveHighlight(-1);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (highlightedIdx >= 0 && options[highlightedIdx] && !options[highlightedIdx].disabled) {
        commitValue(options[highlightedIdx].value);
      }
    }
  };

  const control = (
    <div className={`ui-dropdown ${className}`}>
      {required ? (
        <input
          tabIndex={-1}
          aria-hidden="true"
          className="ui-sr-input"
          required
          value={currentValue}
          onChange={() => {}}
        />
      ) : null}
      <button
        ref={triggerRef}
        id={selectId}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={ariaLabel ?? label ?? placeholder}
        aria-invalid={Boolean(error) || undefined}
        disabled={disabled}
        className={`ui-dropdown__trigger ${size === 'sm' ? 'ui-dropdown__trigger--sm' : ''} ${open ? 'ui-dropdown__trigger--open' : ''}`}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
      >
        {leftIcon ? <span className="ui-dropdown__icon" aria-hidden="true">{leftIcon}</span> : null}
        <span className={`ui-dropdown__value ${isPlaceholder ? 'ui-dropdown__value--placeholder' : ''}`}>
          {displayLabel}
        </span>
        <ChevronDown
          size={15}
          className={`ui-dropdown__chevron ${open ? 'ui-dropdown__chevron--open' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open
        ? createPortal(
            <div
              ref={menuRef}
              id={listboxId}
              role="listbox"
              aria-label={ariaLabel ?? label ?? 'Options'}
              className="ui-dropdown__menu"
              style={menuStyle}
            >
              {options.length === 0 ? (
                <div className="ui-dropdown__empty">No options available</div>
              ) : (
                options.map((opt, idx) => {
                  const isSelected = opt.value === currentValue;
                  const isHighlighted = idx === highlightedIdx;
                  return (
                    <button
                      key={`${opt.value}-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={opt.disabled}
                      className={`ui-dropdown__option ${isSelected ? 'ui-dropdown__option--selected' : ''} ${isHighlighted ? 'ui-dropdown__option--highlighted' : ''}`}
                      onMouseEnter={() => !opt.disabled && setHighlightedIdx(idx)}
                      onClick={() => !opt.disabled && commitValue(opt.value)}
                    >
                      <span className="ui-dropdown__option-label">{opt.label}</span>
                      {isSelected ? <Check size={14} className="ui-dropdown__check" aria-hidden="true" /> : null}
                    </button>
                  );
                })
              )}
            </div>,
            document.body,
          )
        : null}
    </div>
  );

  if (!label) return control;
  return (
    <FormField label={label} htmlFor={selectId} required={required} hint={hint} error={error}>
      {control}
    </FormField>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  hint,
  id,
  required,
  className = '',
  ...props
}) => {
  const autoId = useId();
  const textareaId = id ?? autoId;
  const control = (
    <textarea
      id={textareaId}
      required={required}
      aria-invalid={Boolean(error) || undefined}
      className={`ui-textarea ${className}`}
      {...props}
    />
  );

  if (!label) return control;
  return (
    <FormField label={label} htmlFor={textareaId} required={required} hint={hint} error={error}>
      {control}
    </FormField>
  );
};

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  className = '',
}) => (
  <div className={`ui-input-box ${className}`}>
    <span className="ui-input-icon" aria-hidden="true">
      <Search size={15} />
    </span>
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className="ui-input ui-input--with-icon ui-input--with-clear"
    />
    {value ? (
      <button
        type="button"
        className="ui-input-clear"
        onClick={() => onChange('')}
        aria-label="Clear search"
      >
        <X size={12} />
      </button>
    ) : null}
  </div>
);

interface DatePickerProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
  hint?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  label,
  error,
  hint,
  id,
  required,
  className = '',
  ...props
}) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  const control = (
    <input
      id={inputId}
      type="date"
      required={required}
      aria-invalid={Boolean(error) || undefined}
      className={`ui-input ${className}`}
      {...props}
    />
  );

  if (!label) return control;
  return (
    <FormField label={label} htmlFor={inputId} required={required} hint={hint} error={error}>
      {control}
    </FormField>
  );
};
