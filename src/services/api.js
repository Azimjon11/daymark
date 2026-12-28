async function request(path, options = {}) {
  const headers = new Headers(options.headers);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    credentials: "same-origin",
  });

  if (response.status === 204) return null;

  const responseText = await response.text();
  let result;
  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    if (!response.ok) {
      throw new Error(`The server returned HTTP ${response.status}. Check the backend log for details.`);
    }
    throw new Error("The server returned an invalid response.");
  }
  if (!response.ok) {
    const error = new Error(result.error || "The request could not be completed.");
    error.status = response.status;
    throw error;
  }
  return result;
}

export const api = {
  requestCode: (email) => request("/auth/code", {
    method: "POST",
    body: JSON.stringify({ email }),
  }),
  verifyCode: (email, code) => request("/auth/verify", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  }),
  getSession: () => request("/auth/session"),
  logout: () => request("/auth/logout", { method: "POST" }),
  getHabits: () => request("/habits"),
  createHabit: (habit) => request("/habits", {
    method: "POST",
    body: JSON.stringify(habit),
  }),
  updateHabit: (id, habit) => request(`/habits/${id}`, {
    method: "PATCH",
    body: JSON.stringify(habit),
  }),
  deleteHabit: (id) => request(`/habits/${id}`, { method: "DELETE" }),
  setHabitValue: (id, date, value) => request(`/habits/${id}/values/${date}`, {
    method: "PUT",
    body: JSON.stringify({ value }),
  }),
};
