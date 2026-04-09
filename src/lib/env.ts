export function getOptionalEnv(name: string) {
  const value = process.env[name];
  return value && value.length > 0 ? value : undefined;
}

export function hasDatabaseUrl() {
  return Boolean(getOptionalEnv("DATABASE_URL"));
}
