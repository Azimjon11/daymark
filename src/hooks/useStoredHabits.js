import { useEffect, useState } from 'react';
import { mockHabits } from '../data/mockHabits.js';

const STORAGE_KEY = 'habits-tracker-data';

function loadHabits() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : mockHabits;
  } catch (error) {
    console.error('Could not load saved habits:', error);
    return mockHabits;
  }
}

export default function useStoredHabits() {
  const [habits, setHabits] = useState(loadHabits);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
    } catch (error) {
      console.error('Could not save habits locally:', error);
    }
  }, [habits]);

  return [habits, setHabits];
}
