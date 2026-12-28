import { api } from "./api.js";

const PENDING_KEY = "daymark-pending-email";

function removePendingVerification() {
  try {
    window.sessionStorage.removeItem(PENDING_KEY);
  } catch (error) {
    console.error("Could not clear pending sign-in state:", error);
  }
}

export function getPendingVerification() {
  try {
    const stored = window.sessionStorage.getItem(PENDING_KEY);
    if (!stored) return null;
    const pending = JSON.parse(stored);
    if (
      typeof pending?.email !== "string" ||
      typeof pending?.expiresAt !== "number" ||
      typeof pending?.resendAvailableAt !== "number"
    ) {
      window.sessionStorage.removeItem(PENDING_KEY);
      return null;
    }
    return pending;
  } catch (error) {
    console.error("Could not read pending sign-in state:", error);
    return null;
  }
}

export async function requestEmailCode(email) {
  const pending = await api.requestCode(email);
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch (error) {
    console.error("Could not save pending sign-in state:", error);
  }
  return pending;
}

export async function verifyEmailCode(email, code) {
  const result = await api.verifyCode(email, code);
  removePendingVerification();
  return result;
}
