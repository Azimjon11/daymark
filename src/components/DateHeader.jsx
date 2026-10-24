import dayjs from 'dayjs';

export default function DateHeader({ days }) {
  return (
    <div className="date-header" aria-label="Habit tracking dates">
      <div className="habit-heading">YOUR HABITS</div>
      <div className="dates-grid">
        {days.map((day) => {
          const isToday = day.isSame(dayjs(), 'day');
          return (
            <div className={`date-cell${isToday ? ' is-today' : ''}`} key={day.format('YYYY-MM-DD')}>
              <span className="date-weekday">{day.format('ddd')}</span>
              <span className="date-number">{day.format('D')}</span>
              {isToday && <span className="today-dot" />}
            </div>
          );
        })}
        <div className="progress-heading">LAST 7 DAYS</div>
      </div>
    </div>
  );
}
