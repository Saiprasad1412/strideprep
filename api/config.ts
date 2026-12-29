export function productionDatabase(value?: string) {
  const url = new URL(value || "about:blank");
  if (
    !["postgresql:", "postgres:"].includes(url.protocol) ||
    !url.hostname ||
    !url.username ||
    !url.password ||
    !/^\/[^/]+$/.test(url.pathname) ||
    url.pathname === "/strideprep_dev" ||
    url.searchParams.getAll("sslmode").join() !== "require" ||
    url.searchParams.has("host") ||
    url.searchParams.getAll("sslaccept").join() !== "strict" ||
    url.hash
  )
    throw Error("Expected dedicated PostgreSQL URL with sslmode=require and sslaccept=strict");
  return url;
}

export function productionServer(env: NodeJS.ProcessEnv) {
  const db = productionDatabase(env.DATABASE_URL);
  const origin = new URL(env.APP_ORIGIN || "about:blank");
  if (
    db.username !== "strideprep_runtime" ||
    origin.protocol !== "https:" ||
    origin.origin !== env.APP_ORIGIN ||
    !/^[1-9]\d{0,4}$/.test(env.PORT || "") ||
    Number(env.PORT) > 65535
  )
    throw Error("Expected runtime role, canonical HTTPS APP_ORIGIN and PORT");
  return Number(env.PORT);
}
