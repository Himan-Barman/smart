export function isOriginAllowed(
  origin: string | undefined,
  sameOrigin: string,
  origins: string[],
  production: boolean,
): boolean {
  if (!origin || origin === sameOrigin || origins.includes(origin)) return true;
  return !production && origins.includes("*");
}
