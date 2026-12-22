import React, { useState, useRef, useEffect } from 'react';

/**
 * Tappable quantity badge that turns into a keyboard input when clicked.
 */
export default function EditableQtyInput({
  value,
  onChange,
  min = 0,
  max = 999,
  allowZero = true,
  minWidth = '32px',
  height = '30px',
  fontSize = '15px',
  ariaLabel = 'Quantity',
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const initialValueRef = useRef(value);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      try {
        inputRef.current.select();
      } catch {
        // Ignore selection errors on unsupported mobile inputs
      }
    }
  }, [isEditing]);

  const roundQty = (num) => Math.round(num * 100) / 100;

  const startEditing = (e) => {
    e.stopPropagation();
    initialValueRef.current = value;
    setDraft(String(value));
    setIsEditing(true);
  };

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed === '' || trimmed === '.') {
      setIsEditing(false);
      return;
    }

    const parsed = parseFloat(trimmed);
    if (!Number.isFinite(parsed)) {
      setIsEditing(false);
      return;
    }

    if (parsed <= 0) {
      if (allowZero) {
        onChange(0);
      } else {
        onChange(initialValueRef.current);
      }
      setIsEditing(false);
      return;
    }

    const lowerBound = allowZero ? 0 : Math.max(0.01, min);
    const clamped = Math.min(max, Math.max(lowerBound, roundQty(parsed)));
    onChange(clamped);
    setIsEditing(false);
  };

  const handleInputChange = (e) => {
    const next = e.target.value;
    if (!/^\d*(\.\d{0,2})?$/.test(next)) return;
    setDraft(next);

    if (next !== '' && next !== '.') {
      const parsed = parseFloat(next);
      if (Number.isFinite(parsed) && parsed > 0 && parsed <= max) {
        const lowerBound = allowZero ? 0.01 : Math.max(0.01, min);
        if (parsed >= lowerBound) {
          onChange(roundQty(parsed));
        }
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (initialValueRef.current > 0) {
        onChange(initialValueRef.current);
      }
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        value={draft}
        onClick={(e) => e.stopPropagation()}
        onChange={handleInputChange}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        style={{
          width: `calc(${minWidth} + 14px)`,
          height,
          borderRadius: '7px',
          border: '1.5px solid #3b82f6',
          background: 'var(--bg-card)',
          color: 'var(--text-main)',
          textAlign: 'center',
          fontWeight: '900',
          fontSize,
          padding: '0 4px',
          outline: 'none',
          boxSizing: 'border-box',
        }}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={startEditing}
      aria-label={`${ariaLabel}: ${value}. Tap to edit`}
      title="Tap to type quantity"
      style={{
        minWidth,
        height,
        padding: '0 6px',
        borderRadius: '7px',
        border: '1px dashed rgba(148, 163, 184, 0.4)',
        background: 'transparent',
        color: 'var(--text-main)',
        fontWeight: '900',
        fontSize,
        textAlign: 'center',
        cursor: 'text',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
      }}
    >
      {value}
    </button>
  );
}
