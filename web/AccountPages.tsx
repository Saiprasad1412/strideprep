import { useState, useEffect, type FormEvent } from "react";
import { ShieldCheck, ArrowRight } from "lucide-react";
type User = { name: string; email: string; preferences: { timeZone: string } };
type State = { user: User | null; recovery: boolean };
export function useSession() {
  const [state, set] = useState<State>();
  const [error, fail] = useState(false);
  useEffect(() => {
    const load = () =>
      fetch("/api/auth/session", { signal: AbortSignal.timeout(10000) })
        .then((r) => {
          if (!r.ok) throw Error();
          return r.json();
        })
        .then((data) => {
          set(data);
          fail(false);
        })
        .catch(() => fail(true));
    void load();
    const refresh = () => {
      void load();
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  return { state, error, set };
}
const titles: Record<string, string> = {
  login: "Welcome back",
  register: "Create your account",
  forgot: "Recover access",
  reset: "Choose a new password",
  account: "Account settings",
  profile: "Your profile",
  settings: "Settings",
};
export const page = location.pathname.slice(1).replace(/\/+$/, "");
export function Account({
  session,
  theme,
}: {
  theme: { preference: string; update: (value: string) => void };
  session: ReturnType<typeof useSession>;
}) {
  const { state, error, set } = session;
  const [busy, start] = useState("");
  const [notice, tell] = useState("");
  const [problem, report] = useState("");
  if (error)
    return (
      <p role="alert">
        Couldn’t check your session.{" "}
        <a className="underline" href="">
          Retry
        </a>
      </p>
    );
  if (!state)
    return (
      <p role="status" className="motion-safe:animate-pulse">
        Checking your session…
      </p>
    );
  const { user, recovery } = state;
  const view = user
    ? page === "profile" || page === "settings"
      ? page
      : "account"
    : ["profile", "settings", "account"].includes(page)
      ? "login"
      : page;
  async function submit(e: FormEvent<HTMLFormElement>, action: string) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    start(action);
    report("");
    tell("");
    try {
      const r = await fetch("/api/auth/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        signal: AbortSignal.timeout(15000),
      });
      const data = await r.json();
      if (!r.ok) {
        if (r.status === 401 && user && action !== "password")
          set({ user: null, recovery });
        report(data.error);
        return;
      }
      if (action === "forgot") {
        tell(data.message);
        return;
      }
      if (action === "profile") {
        set({ user: data.user, recovery });
        tell("Profile saved.");
        return;
      }
      location.replace(
        data.user
          ? action === "register"
            ? "/onboarding"
            : action === "login"
              ? "/dashboard"
              : "/account"
          : action === "logout"
            ? "/"
            : "/login?updated",
      );
    } catch {
      report(
        "Unable to confirm this request. Check your connection and retry.",
      );
    } finally {
      start("");
    }
  }
  const button = (action: string, label: string) => (
    <button
      disabled={!!busy}
      className="flex justify-center items-center gap-3 rounded-xl bg-[#12483b] dark:bg-[#dbfa86] dark:text-[#103c35] text-white font-semibold py-3 px-5 disabled:opacity-60"
    >
      {busy === action ? "Working…" : label}
      <ArrowRight size={17} />
    </button>
  );
  const field = (
    id: string,
    label: string,
    type = "text",
    initial?: string,
  ) => (
    <label>
      {label}
      <input
        required
        type={type}
        name={id}
        defaultValue={initial}
        autoComplete={
          id === "currentPassword" || (type === "password" && view === "login")
            ? "current-password"
            : type === "password"
              ? "new-password"
              : id === "token"
                ? "one-time-code"
                : id
        }
        minLength={type === "password" ? 12 : 1}
        maxLength={type === "password" ? 128 : id === "name" ? 70 : 254}
      />
    </label>
  );
  const pass = field(
    "password",
    view === "login" ? "Password" : "New password · 12–128 characters",
    "password",
  );
  return (
    <section className="account max-w-lg mx-auto mt-4 sm:mt-12 p-6 sm:p-10 border rounded-3xl shadow-sm bg-white dark:bg-white/5">
      <ShieldCheck
        className="mb-5 text-emerald-700 dark:text-lime-200"
        size={32}
      />
      <h1 className="font-bold text-3xl tracking-tight">{titles[view]}</h1>
      {user ? (
        <div key={user.email}>
          <p className="break-all opacity-75 mt-2">{user.email}</p>
          {view === "settings" ? (
            <div className="grid gap-3 mt-6">
              <p className="font-semibold break-words">
                {user.name} · {user.preferences.timeZone}
              </p>
              <a className="underline" href="/profile">
                Edit name and study time zone
              </a>
              <a className="underline" href="/smart-revision">
                Adjust revision intervals
              </a>
              <label>
                Theme on this browser
                <select
                  value={theme.preference}
                  onChange={(e) => theme.update(e.target.value)}
                >
                  <option value="system">Use device theme</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </label>
            </div>
          ) : (
            <form onSubmit={(e) => submit(e, "profile")}>
              {field("name", "Display name", "text", user.name)}
              <label>
                Study time zone
                <select
                  name="timeZone"
                  defaultValue={user.preferences.timeZone}
                >
                  {Array.from(
                    new Set([
                      "UTC",
                      user.preferences.timeZone,
                      "Asia/Kolkata",
                      ...Intl.supportedValuesOf("timeZone"),
                    ]),
                  ).map((z) => (
                    <option key={z}>{z}</option>
                  ))}
                </select>
              </label>
              {button("profile", "Save profile")}
            </form>
          )}
          {view === "profile" ? (
            <a href="/settings" className="block underline my-6">
              Password and settings
            </a>
          ) : (
            <details className="border-y py-5 my-6">
              <summary className="cursor-pointer font-semibold">
                Change password
              </summary>
              <form onSubmit={(e) => submit(e, "password")}>
                {field("currentPassword", "Current password", "password")}
                {pass}
                <p>Changing your password signs you out on all devices.</p>
                {button("password", "Update password")}
              </form>
            </details>
          )}
          <div className="flex flex-wrap justify-between gap-3">
            {["logout", "revoke"].map((a) => (
              <form key={a} className="!mt-0" onSubmit={(e) => submit(e, a)}>
                <button disabled={!!busy} className="underline">
                  {a === "logout" ? "Sign out" : "Sign out on all devices"}
                </button>
              </form>
            ))}
          </div>
        </div>
      ) : (
        <>
          {location.search === "?updated" && (
            <p className="mt-3">
              Signed out on all devices. Sign in to continue.
            </p>
          )}
          {view === "forgot" && !recovery ? (
            <p className="mt-5">
              Email recovery is not configured for this instance. No email will be
              sent. If you’re signed in on another device, change your password
              in Account settings.
            </p>
          ) : (
            <form onSubmit={(e) => submit(e, view)}>
              {view === "register" && field("name", "Display name")}
              {view === "reset"
                ? field("token", "Reset code")
                : field("email", "Email address", "email")}
              {view !== "forgot" && pass}
              {button(
                view,
                (
                  {
                    register: "Create account",
                    login: "Sign in",
                    forgot: "Request reset code",
                    reset: "Reset password",
                  } as Record<string, string>
                )[view],
              )}
            </form>
          )}
          <nav className="mt-6 flex flex-wrap justify-between gap-4 text-sm font-semibold underline">
            {view === "login" ? (
              <>
                <a href="/register">Create account</a>
                <a href="/forgot">Forgot password?</a>
              </>
            ) : (
              <a href="/login">Back to sign in</a>
            )}
            {view === "forgot" && <a href="/reset">Use a reset code</a>}
          </nav>
        </>
      )}
      {problem && (
        <p role="alert" className="mt-5 text-red-700 dark:text-red-300">
          {problem}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-5">
          {notice}
        </p>
      )}
    </section>
  );
}
