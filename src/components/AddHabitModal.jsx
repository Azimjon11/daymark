import { useEffect, useState } from 'react';

const colors = ['#f4a950', '#8b77e8', '#56a884', '#df7e86', '#5789c7', '#37a7ae', '#ce7bb5', '#6c7a89'];

export default function AddHabitModal({ habit, onClose, onSave }) {
  const [name, setName] = useState(habit?.name ?? '');
  const [type, setType] = useState(habit?.type ?? 'boolean');
  const [unit, setUnit] = useState(habit?.unit ?? '');
  const [color, setColor] = useState(habit?.color ?? colors[0]);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const submit = (event) => {
    event.preventDefault();
    if (!name.trim() || (type !== 'boolean' && !unit.trim())) return;
    onSave({ name, type, unit, color });
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="habit-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading">
          <div>
            <span className="eyebrow">{habit ? 'MAKE A CHANGE' : 'A LITTLE BETTER, EVERY DAY'}</span>
            <h2 id="modal-title">{habit ? 'Edit habit' : 'Create a habit'}</h2>
          </div>
          <button type="button" className="modal-close icon-button" onClick={onClose} aria-label="Close dialog"><CloseIcon /></button>
        </div>
        <form onSubmit={submit}>
          <label className="form-label" htmlFor="habit-name">Habit name</label>
          <input id="habit-name" className="form-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Take a mindful break" autoFocus required maxLength={48} />

          <span className="form-label">How do you track it?</span>
          <div className="type-options">
            <TypeOption value="boolean" selected={type} onSelect={setType} title="Complete" description="Done or not done" icon={<CheckIcon />} />
            <TypeOption value="quantity" selected={type} onSelect={setType} title="Quantity" description="Measure an amount" icon={<MeasureIcon />} />
            <TypeOption value="count" selected={type} onSelect={setType} title="Count" description="Count repetitions" icon={<CountIcon />} />
          </div>

          {type !== 'boolean' && (
            <>
              <label className="form-label" htmlFor="habit-unit">Unit</label>
              <input id="habit-unit" className="form-input" value={unit} onChange={(event) => setUnit(event.target.value)} placeholder={type === 'quantity' ? 'e.g. km, minutes' : 'e.g. pages, glasses'} maxLength={16} required />
            </>
          )}

          <span className="form-label color-label">Choose a color</span>
          <div className="color-options">
            {colors.map((option) => (
              <button type="button" key={option} className={`color-choice${color === option ? ' selected' : ''}`} style={{ '--choice-color': option }} onClick={() => setColor(option)} aria-label={`Select ${option} color`} aria-pressed={color === option} />
            ))}
          </div>
          <div className="modal-footer">
            <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
            <button type="submit" className="button button-primary">{habit ? 'Save changes' : 'Add habit'} <ArrowIcon /></button>
          </div>
        </form>
      </section>
    </div>
  );
}

function TypeOption({ value, selected, onSelect, title, description, icon }) {
  return (
    <button type="button" className={`type-option${selected === value ? ' selected' : ''}`} onClick={() => onSelect(value)} aria-pressed={selected === value}>
      <span className="type-icon">{icon}</span>
      <span><strong>{title}</strong><small>{description}</small></span>
    </button>
  );
}

function CheckIcon() { return <svg viewBox="0 0 18 18" aria-hidden="true"><path d="m3.5 9 3.4 3.3 7.6-7.5" /></svg>; }
function MeasureIcon() { return <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 13.5 13.5 3l2 2L5 15.5H3v-2ZM9.5 7l1.5 1.5m.5-4L13 6" /></svg>; }
function CountIcon() { return <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M6 3 4.5 15M12 3l-1.5 12M3 7h12M2.5 11h12" /></svg>; }
function CloseIcon() { return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>; }
function ArrowIcon() { return <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3.5 9h11m-4.5-4.5L14.5 9 10 13.5" /></svg>; }
