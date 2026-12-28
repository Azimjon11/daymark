import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import AddHabitModal from "./components/AddHabitModal.jsx";
import DateHeader from "./components/DateHeader.jsx";
import HabitCard from "./components/HabitCard.jsx";
import HabitRow from "./components/HabitRow.jsx";
import useStoredHabits from "./hooks/useStoredHabits.js";
import LoginPage from "./pages/LoginPage.jsx";
import VerifyPage from "./pages/VerifyPage.jsx";
import { api } from "./services/api.js";
import { getHabitProgress, getWeekDays } from "./utils/habits.js";

function HabitsPage() {
  const {
    habits,
    loading,
    error,
    reload,
    reportError,
    createHabit: addHabit,
    updateHabit,
    deleteHabit,
    setHabitValue,
  } = useStoredHabits();
  const [weekEnd, setWeekEnd] = useState(dayjs());
  const [filter, setFilter] = useState("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const profileMenuRef = useRef(null);
  const days = useMemo(() => getWeekDays(weekEnd), [weekEnd]);
  const visibleHabits = habits.filter(
    (habit) => filter === "all" || habit.type === filter,
  );
  const today = dayjs();
  const isCurrentWeek = weekEnd.isSame(today, "day");
  const completion = habits.length
    ? Math.round(
        habits.reduce((sum, habit) => sum + getHabitProgress(habit, days), 0) /
          habits.length,
      )
    : 0;
  const completedToday = habits.filter((habit) => {
    const value = habit.values[today.format("YYYY-MM-DD")];
    return habit.type === "boolean" ? value === true : Number(value) > 0;
  }).length;

  const changeValue = (habitId, date, value) => {
    void setHabitValue(habitId, date, value);
  };

  const saveHabit = async (form) => {
    if (editingHabit) {
      if (!await updateHabit(editingHabit.id, form)) return;
    } else {
      if (!await addHabit(form)) return;
    }
    closeModal();
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingHabit(null);
  };

  const openEdit = (habit) => {
    setEditingHabit(habit);
    setModalOpen(true);
  };
  
  useEffect(() => {
    if (!checked) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!profileMenuRef.current?.contains(event.target)) {
        setChecked(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [checked]);

  function openProfile() {
    setChecked((isOpen) => !isOpen);
  }
  
  const navigate = useNavigate();
  async function logout() {
    setChecked(false);
    try {
      await api.logout();
      navigate("/login", { replace: true });
    } catch (logoutError) {
      reportError(logoutError.message || "Could not sign out.");
    }
  }
  
  return (
    <main
      className="app-shell"
      onClick={() => {
        if (filterOpen) setFilterOpen(false);
        if (optionsOpen) setOptionsOpen(false);
      }}
    >
      <div className="page-container">
        <header className="topbar">
          <a className="brand" href="/" aria-label="Habits home">
            <span className="brand-mark">
              <BrandIcon />
            </span>
            <span>
              daymark<span className="brand-period">.</span>
            </span>
          </a>
          <div className="topbar-right" ref={profileMenuRef}>
            <button
              type="button"
              className="avatar"
              aria-label="Your profile"
              aria-haspopup="menu"
              aria-expanded={checked}
              onClick={openProfile}
            >
              J
            </button>
            <div className={`avatar-divider${checked ? " clicked" : ""}`} role="menu">
              <button type="button" role="menuitem" onClick={logout}>Log out</button>
            </div>
          </div>
        </header>

        <section className="page-intro">
          <div className="intro-copy">
            <span className="eyebrow">YOUR PERSONAL ROUTINE</span>
            <h1>
              Habits<span className="heading-period">.</span>
            </h1>
            <p>Small steps, repeated daily, lead to remarkable change.</p>
          </div>
          <div className="intro-stats">
            <div className="stat-block">
              <span className="stat-label">TODAY</span>
              <strong>
                {completedToday}
                <span> / {habits.length}</span>
              </strong>
              <small>habits complete</small>
            </div>
            <div className="stat-divider" />
            <div className="stat-block">
              <span className="stat-label">THIS WEEK</span>
              <strong>
                {completion}
                <span>%</span>
              </strong>
              <small>average completion</small>
            </div>
          </div>
        </section>

        <section className="tracker-panel" aria-label="Habit tracker">
          {error && (
            <div className="tracker-error" role="alert">
              <span>{error}</span>
              <button type="button" onClick={reload}>Reload</button>
            </div>
          )}
          {loading && <p className="tracker-status" role="status">Loading your habits…</p>}
          <div className="tracker-toolbar">
            <div className="date-navigation">
              <button
                type="button"
                className="icon-button date-arrow"
                onClick={() => setWeekEnd((date) => date.subtract(7, "day"))}
                aria-label="Previous 7 days"
              >
                <ChevronIcon direction="left" />
              </button>
              <div className="range-title">
                <strong>
                  {days[0].format("MMM D")} <span>—</span>{" "}
                  {days[6].format("MMM D, YYYY")}
                </strong>
                <small>
                  {isCurrentWeek
                    ? "Your last 7 days"
                    : isBeforeCurrentWeek(weekEnd)
                      ? "Looking back"
                      : "Looking ahead"}
                </small>
              </div>
              <button
                type="button"
                className="icon-button date-arrow"
                onClick={() => setWeekEnd((date) => date.add(7, "day"))}
                aria-label="Next 7 days"
              >
                <ChevronIcon direction="right" />
              </button>
              {!isCurrentWeek && (
                <button
                  type="button"
                  className="today-button"
                  onClick={() => setWeekEnd(dayjs())}
                >
                  Today
                </button>
              )}
            </div>
            <div className="toolbar-actions">
              <div className="popover-anchor">
                <button
                  type="button"
                  className={`button button-outline${filter !== "all" ? " active-filter" : ""}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setFilterOpen((open) => !open);
                    setOptionsOpen(false);
                  }}
                >
                  <FilterIcon /> <span>Filter</span>
                  {filter !== "all" && <span className="filter-dot" />}
                </button>
                {filterOpen && (
                  <div
                    className="popover filter-popover"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <span className="popover-title">SHOW HABITS</span>
                    {[
                      ["all", "All habits"],
                      ["boolean", "Complete"],
                      ["quantity", "Quantity"],
                      ["count", "Count"],
                    ].map(([value, label]) => (
                      <button
                        type="button"
                        className={`popover-option${filter === value ? " selected" : ""}`}
                        onClick={() => {
                          setFilter(value);
                          setFilterOpen(false);
                        }}
                        key={value}
                      >
                        {label}
                        {filter === value && <CheckSmall />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="popover-anchor options-anchor">
                <button
                  type="button"
                  className="button button-icon-outline"
                  aria-label="More options"
                  onClick={(event) => {
                    event.stopPropagation();
                    setOptionsOpen((open) => !open);
                    setFilterOpen(false);
                  }}
                >
                  <MoreIcon />
                </button>
                {optionsOpen && (
                  <div
                    className="popover options-popover"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <span className="popover-title">OPTIONS</span>
                    <div className="popover-option">
                      <span>Account sync</span>
                      <span className="storage-status">On</span>
                    </div>
                    <p className="popover-note">
                      Your habits are saved to your account.
                    </p>
                  </div>
                )}
              </div>
              <button
                type="button"
                className="button button-primary add-button"
                onClick={() => {
                  setEditingHabit(null);
                  setModalOpen(true);
                }}
              >
                <PlusIcon />
                <span>Add habit</span>
              </button>
            </div>
          </div>

          <div className="desktop-tracker">
            <DateHeader days={days} />
            {visibleHabits.map((habit) => (
              <HabitRow
                key={habit.id}
                habit={habit}
                days={days}
                progress={getHabitProgress(habit, days)}
                onValueChange={changeValue}
                onEdit={openEdit}
                onDelete={deleteHabit}
              />
            ))}
          </div>

          <div className="mobile-tracker">
            <div className="mobile-date-summary">
              <span>DAILY CHECK-IN</span>
              <strong>
                Swipe to explore your week <span>→</span>
              </strong>
            </div>
            {visibleHabits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                days={days}
                progress={getHabitProgress(habit, days)}
                onValueChange={changeValue}
                onEdit={openEdit}
                onDelete={deleteHabit}
              />
            ))}
          </div>
          {!loading && !error && visibleHabits.length === 0 && (
            <div className="empty-state">
              <span className="empty-icon">
                <SparkleIcon />
              </span>
              <strong>No habits here yet</strong>
              <p>
                {habits.length
                  ? "Try changing your filter to see other habits."
                  : "Add your first habit and make today count."}
              </p>
            </div>
          )}

          <footer className="tracker-footer">
            <span>
              <span className="footer-dot" /> Your progress is saved
              automatically
            </span>
            <span>
              {visibleHabits.length}{" "}
              {visibleHabits.length === 1 ? "habit" : "habits"} shown
            </span>
          </footer>
        </section>

        <footer className="page-footer">
          <span>Made for the little things that add up.</span>
          <span>
            TAKE IT ONE DAY AT A TIME <span className="footer-sun">✳</span>
          </span>
        </footer>
      </div>
      {modalOpen && (
        <AddHabitModal
          habit={editingHabit}
          onClose={closeModal}
          onSave={saveHabit}
        />
      )}
    </main>
  );
}

function isBeforeCurrentWeek(date) {
  return date.isBefore(dayjs(), "day");
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/verify" element={<VerifyPage />} />
      <Route path="/dashboard" element={<ProtectedDashboard />} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

function ProtectedDashboard() {
  const [status, setStatus] = useState("checking");
  const [error, setError] = useState("");

  const checkSession = useCallback(async () => {
    setStatus("checking");
    setError("");
    try {
      await api.getSession();
      setStatus("authenticated");
    } catch (sessionError) {
      if (sessionError.status === 401) {
        setStatus("unauthenticated");
      } else {
        setError(sessionError.message || "Could not check your sign-in status.");
        setStatus("error");
      }
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  if (status === "checking") {
    return <main className="app-shell"><p className="tracker-status" role="status">Checking your sign-in…</p></main>;
  }
  if (status === "unauthenticated") return <Navigate to="/login" replace />;
  if (status === "error") {
    return (
      <main className="app-shell">
        <div className="tracker-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={checkSession}>Try again</button>
        </div>
      </main>
    );
  }
  return <HabitsPage />;
}

function BrandIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m5 13 4 4L19 7" />
      <path d="M12 22a10 10 0 1 0-10-10" />
    </svg>
  );
}
function ChevronIcon({ direction }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d={direction === "left" ? "m12.5 4-6 6 6 6" : "m7.5 4 6 6-6 6"} />
    </svg>
  );
}
function FilterIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3 5h14M5.5 10h9M8 15h4" />
    </svg>
  );
}
function MoreIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="4" cy="10" r="1" />
      <circle cx="10" cy="10" r="1" />
      <circle cx="16" cy="10" r="1" />
    </svg>
  );
}
function PlusIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 4v12M4 10h12" />
    </svg>
  );
}
function CheckSmall() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="m3 8 3.2 3.2L13 4.5" />
    </svg>
  );
}
function SparkleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m12 2 1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6L12 2Zm7 13 .8 3.2L23 19l-3.2.8L19 23l-.8-3.2L15 19l3.2-.8L19 15Z" />
    </svg>
  );
}

export default App;
