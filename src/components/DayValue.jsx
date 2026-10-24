import { useEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';

export default function DayValue({ habit, day, value, onChange }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);
  const skipBlurCommit = useRef(false);
  const dateKey = day.format('YYYY-MM-DD');
  const isToday = day.isSame(dayjs(), 'day');

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  if (habit.type === 'boolean') {
    const completed = value === true;
    return (
      <button
        type="button"
        className={`day-status boolean-status${completed ? ' is-complete' : ''}${isToday ? ' today-status' : ''}`}
        style={{ '--habit-color': habit.color }}
        onClick={() => onChange(habit.id, dateKey, !completed)}
        aria-label={`${habit.name}, ${day.format('dddd MMMM D')}: ${completed ? 'completed' : 'not completed'}. Toggle`}
      >
        {completed ? <CheckIcon /> : <span className="empty-mark" />}
      </button>
    );
  }

  const hasValue = Number(value) > 0;
  const displayValue = hasValue ? `${value}${habit.unit ? ` ${habit.unit}` : ''}` : '—';
  const save = () => {
    const number = Number(draft);
    if (draft.trim() === '' || !Number.isFinite(number) || number < 0) {
      setEditing(false);
      return;
    }
    onChange(habit.id, dateKey, number);
    setEditing(false);
  };

  return (
    <div className="day-value-wrap">
      {editing ? (
        <input
          ref={inputRef}
          className="day-value-input"
          type="number"
          min="0"
          step={habit.type === 'quantity' ? '0.1' : '1'}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            if (skipBlurCommit.current) {
              skipBlurCommit.current = false;
              return;
            }
            save();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              skipBlurCommit.current = true;
              save();
            }
            if (event.key === 'Escape') {
              skipBlurCommit.current = true;
              setEditing(false);
            }
          }}
          aria-label={`Enter ${habit.name} value for ${day.format('MMMM D')}`}
        />
      ) : (
        <button
          type="button"
          className={`day-status numeric-status${hasValue ? ' has-value' : ''}${isToday ? ' today-status' : ''}`}
          style={{ '--habit-color': habit.color }}
          onClick={() => {
            setDraft(hasValue ? String(value) : '');
            setEditing(true);
          }}
          aria-label={`Edit ${habit.name} value for ${day.format('MMMM D')}, currently ${displayValue}`}
        >
          {displayValue}
        </button>
      )}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="m3.5 8.2 3 3 6-6.2" />
    </svg>
  );
}
