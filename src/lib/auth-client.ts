"use client";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

/**
 * A full page load on purpose: after signing in or out, the server must choose the screen
 * again and nothing from the previous session may stay in memory.
 */
export function restartApp() {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/");
}

export async function signOut() {
  await authClient.signOut();
  restartApp();
}
