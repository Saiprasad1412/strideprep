import pages from "../routes.json";

export const routes: Record<string, string> = pages.routes;
export const labels: Record<string, string> = { ...routes, ...pages.labels };
