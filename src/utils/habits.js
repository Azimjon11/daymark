import dayjs from 'dayjs';

export function getWeekDays(endDate) {
  return Array.from({ length: 7 }, (_, index) =>
    dayjs(endDate).subtract(6 - index, 'day'),
  );
}

export function getHabitProgress(habit, days) {
  if (!days.length) return 0;
  const completed = days.filter((day) => {
    const value = habit.values[day.format('YYYY-MM-DD')];
    return habit.type === 'boolean' ? value === true : Number(value) > 0;
  }).length;
  return Math.round((completed / days.length) * 100);
}
