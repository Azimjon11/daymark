import dayjs from 'dayjs';

const today = dayjs();
const daysAgo = (days) => today.subtract(days, 'day').format('YYYY-MM-DD');
console.log(daysAgo(0));
export const mockHabits = [
  {
    id: 'wake-early',
    name: 'Wake up early',
    type: 'boolean',
    color: '#f4a950',
    values: {
      [daysAgo(6)]: true,
      [daysAgo(5)]: true,
      [daysAgo(4)]: false,
      [daysAgo(3)]: true,
      [daysAgo(2)]: true,
      [daysAgo(1)]: true,
      [daysAgo(0)]: true,
    },
  },
  {
    id: 'exercise',
    name: 'Exercise',
    type: 'boolean',
    color: '#8b77e8',
    values: {
      [daysAgo(6)]: true,
      [daysAgo(5)]: false,
      [daysAgo(4)]: true,
      [daysAgo(3)]: true,
      [daysAgo(2)]: false,
      [daysAgo(1)]: true,
      [daysAgo(0)]: false,
    },
  },
  {
    id: 'run',
    name: 'Go for a run',
    type: 'quantity',
    unit: 'km',
    color: '#56a884',
    values: {
      [daysAgo(6)]: 3.2,
      [daysAgo(5)]: 0,
      [daysAgo(4)]: 5,
      [daysAgo(3)]: 2.5,
      [daysAgo(2)]: 0,
      [daysAgo(1)]: 4.1,
        [daysAgo(0)]: 0,
    },
  },
  {
    id: 'read',
    name: 'Read',
    type: 'count',
    unit: 'pages',
    color: '#df7e86',
    values: {
      [daysAgo(6)]: 24,
      [daysAgo(5)]: 30,
      [daysAgo(4)]: 0,
      [daysAgo(3)]: 18,
      [daysAgo(2)]: 42,
      [daysAgo(1)]: 26,
      [daysAgo(0)]: 12,
    },
  },
  {
    id: 'chinese',
    name: 'Learn Chinese',
    type: 'boolean',
    color: '#5789c7',
    values: {
      [daysAgo(6)]: false,
      [daysAgo(5)]: true,
      [daysAgo(4)]: true,
      [daysAgo(3)]: true,
      [daysAgo(2)]: true,
      [daysAgo(1)]: false,
      [daysAgo(0)]: true,
    },
  },
];
