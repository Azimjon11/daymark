import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api.js";

export default function useStoredHabits() {
  const navigate = useNavigate();
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHabits = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await api.getHabits();
      setHabits(result.habits);
    } catch (loadError) {
      if (loadError.status === 401) {
        navigate("/login", { replace: true });
        return;
      }
      setError(loadError.message || "Could not load your habits.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    void loadHabits();
  }, [loadHabits]);

  const createHabit = async (habitData) => {
    setError("");
    try {
      const result = await api.createHabit(habitData);
      setHabits((current) => [...current, result.habit]);
      return result.habit;
    } catch (saveError) {
      if (saveError.status === 401) navigate("/login", { replace: true });
      setError(saveError.message || "Could not create the habit.");
      return null;
    }
  };

  const updateHabit = async (id, habitData) => {
    setError("");
    try {
      const result = await api.updateHabit(id, habitData);
      setHabits((current) => current.map((habit) =>
        habit.id === id ? result.habit : habit,
      ));
      return true;
    } catch (saveError) {
      if (saveError.status === 401) navigate("/login", { replace: true });
      setError(saveError.message || "Could not update the habit.");
      return false;
    }
  };

  const deleteHabit = async (id) => {
    setError("");
    try {
      await api.deleteHabit(id);
      setHabits((current) => current.filter((habit) => habit.id !== id));
      return true;
    } catch (deleteError) {
      if (deleteError.status === 401) navigate("/login", { replace: true });
      setError(deleteError.message || "Could not delete the habit.");
      return false;
    }
  };

  const setHabitValue = async (id, date, value) => {
    setError("");
    try {
      await api.setHabitValue(id, date, value);
      setHabits((current) => current.map((habit) => (
        habit.id === id
          ? { ...habit, values: { ...habit.values, [date]: value } }
          : habit
      )));
    } catch (saveError) {
      if (saveError.status === 401) navigate("/login", { replace: true });
      setError(saveError.message || "Could not save this habit value.");
    }
  };

  return {
    habits,
    loading,
    error,
    reportError: setError,
    reload: loadHabits,
    createHabit,
    updateHabit,
    deleteHabit,
    setHabitValue,
  };
}
