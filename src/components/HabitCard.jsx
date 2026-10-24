import DayValue from './DayValue.jsx';
import ProgressIndicator from './ProgressIndicator.jsx';

export default function HabitCard({ habit, days, progress, onValueChange, onEdit, onDelete }) {
  return (
    <article className="habit-card" style={{ '--habit-color': habit.color }}>
      <div className="card-heading">
        <span className="habit-color-dot" />
        <div className="habit-name-wrap">
          <span className="habit-name">{habit.name}</span>
          <span className="habit-type">{habit.type === 'boolean' ? 'Daily habit' : `${habit.type === 'quantity' ? 'Quantity' : 'Count'}${habit.unit ? ` · ${habit.unit}` : ''}`}</span>
        </div>
        <div className="habit-actions">
          <button type="button" className="icon-button" onClick={() => onEdit(habit)} aria-label={`Edit ${habit.name}`}>
            <EditIcon />
          </button>
          <button type="button" className="icon-button delete-action" onClick={() => onDelete(habit.id)} aria-label={`Delete ${habit.name}`}>
            <TrashIcon />
          </button>
        </div>
      </div>
      <div className="card-progress">
        <span className="progress-label">7-day progress</span>
        <ProgressIndicator value={progress} />
      </div>
      <div className="mobile-days-scroller" aria-label={`${habit.name} daily values`}>
        {days.map((day) => (
          <div className={`mobile-day${day.isSame(new Date(), 'day') ? ' is-today' : ''}`} key={day.format('YYYY-MM-DD')}>
            <span className="mobile-day-label">{day.format('ddd')}</span>
            <span className="mobile-day-number">{day.format('D')}</span>
            <DayValue habit={habit} day={day} value={habit.values[day.format('YYYY-MM-DD')]} onChange={onValueChange} />
          </div>
        ))}
      </div>
    </article>
  );
}

function EditIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m13.8 3.2 3 3M4 16l3.6-.8L16.6 6a2.1 2.1 0 0 0-3-3L4.6 12 4 16Z" /></svg>;
}

function TrashIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 6h11M8 6V4h4v2m2.5 0-.7 10H6.2L5.5 6m3 3v4m3-4v4" /></svg>;
}
