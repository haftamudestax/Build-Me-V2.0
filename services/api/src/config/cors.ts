const BUILT_IN_ORIGINS = [
  "https://haftamu-desta.vercel.app",
  "http://localhost:5173",
  "http://localhost:5174",
];

// Vercel makes a new address for every preview deployment of this project.
const PREVIEW_ORIGIN =
  /^https:\/\/haftamu-desta-[a-z0-9]+-haftamudestaxs-projects\.vercel\.app$/;

/** Extra addresses from the CORS_ORIGINS setting, separated by commas. */
function configuredOrigins(): string[] {
  return (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

export function isAllowedOrigin(
  origin: string | undefined,
  extra: readonly string[] = configuredOrigins(),
): boolean {
  // No Origin header: not a browser page (curl, server to server).
  if (!origin) return true;

  return (
    BUILT_IN_ORIGINS.includes(origin) ||
    extra.includes(origin) ||
    PREVIEW_ORIGIN.test(origin)
  );
}