// Preview access is explicit and never substitutes for a failed sign-in.
export const DEMO_ENABLED =
  import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO_LOGINS === "true";
