"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "../lib/supabase/client";

type SavedWorkspace = {
  discoveredStocks: { symbol: string; name: string; exchange: string }[];
  watchlist: string[];
  alerts: {
    id: string;
    symbol: string;
    condition: "Above" | "Below";
    target: number;
    createdAt: string;
  }[];
};

const storageKey = "obsidian-wealth-demo-v1";
const supabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
);

function subscribeToLocationChange(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

function hasAuthCallbackError() {
  return new URLSearchParams(window.location.search).get("auth") === "error";
}

function restoreWorkspace(workspace: unknown) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(workspace));
    window.dispatchEvent(new CustomEvent("workspace-state-hydrated"));
  } catch {
    return false;
  }
  return true;
}

export function WorkspaceAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!supabaseConfigured);
  const [syncMessage, setSyncMessage] = useState(
    supabaseConfigured ? "" : "Configure Supabase to enable Google sign-in",
  );
  const [authNotice, setAuthNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [emailMode, setEmailMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const [emailError, setEmailError] = useState("");
  const callbackError = useSyncExternalStore(
    subscribeToLocationChange,
    hasAuthCallbackError,
    () => false,
  );

  useEffect(() => {
    if (!supabaseConfigured) return;

    const supabase = createClient();
    let active = true;

    void supabase.auth.getUser().then(({ data }) => {
      if (active) {
        setUser(data.user);
        setReady(true);
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) setAuthNotice("");
      setReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    const userId = user.id;
    const supabase = createClient();
    let active = true;
    let cloudReady = false;
    let saveQueue = Promise.resolve();

    async function saveWorkspace(workspace: SavedWorkspace) {
      try {
        const { error } = await supabase
          .from("user_progress")
          .upsert({ user_id: userId, workspace_state: workspace }, { onConflict: "user_id" });
        if (active) setSyncMessage(error ? "Cloud save unavailable" : "Progress saved");
      } catch {
        if (active) setSyncMessage("Cloud save unavailable");
      }
    }

    function queueSave(workspace: SavedWorkspace) {
      saveQueue = saveQueue.then(() => saveWorkspace(workspace));
    }

    async function loadWorkspace() {
      const { data, error } = await supabase
        .from("user_progress")
        .select("workspace_state")
        .eq("user_id", userId)
        .maybeSingle();

      if (!active) return;
      if (error) {
        setSyncMessage("Cloud save setup required");
        cloudReady = true;
        return;
      }

      if (data?.workspace_state) {
        restoreWorkspace(data.workspace_state);
        setSyncMessage("Progress restored");
      } else {
        const localState = window.localStorage.getItem(storageKey);
        if (localState) {
          try {
            await saveWorkspace(JSON.parse(localState) as SavedWorkspace);
          } catch {
            setSyncMessage("Local progress could not be uploaded");
          }
        } else {
          setSyncMessage("Cloud save is on");
        }
      }
      cloudReady = true;
    }

    function onWorkspaceChange(event: Event) {
      if (!cloudReady) return;
      const workspace = (event as CustomEvent<SavedWorkspace>).detail;
      if (workspace) queueSave(workspace);
    }

    function onStorageChange(event: StorageEvent) {
      if (!cloudReady || event.key !== storageKey || !event.newValue) return;
      try {
        queueSave(JSON.parse(event.newValue) as SavedWorkspace);
      } catch {
        setSyncMessage("Progress could not be synced");
      }
    }

    window.addEventListener("workspace-state-change", onWorkspaceChange);
    window.addEventListener("storage", onStorageChange);
    void loadWorkspace();

    return () => {
      active = false;
      window.removeEventListener("workspace-state-change", onWorkspaceChange);
      window.removeEventListener("storage", onStorageChange);
    };
  }, [user]);

  async function signIn() {
    if (!supabaseConfigured) {
      setSyncMessage("Configure Supabase to enable Google sign-in");
      return;
    }
    setBusy(true);
    setAuthNotice("");
    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) setAuthNotice(error.message);
    } catch (error) {
      setAuthNotice(error instanceof Error ? error.message : "Google sign-in could not be started.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!supabaseConfigured) return;
    setBusy(true);
    setAuthNotice("");
    try {
      const { error } = await createClient().auth.signOut();
      if (error) setAuthNotice(error.message);
    } catch (error) {
      setAuthNotice(error instanceof Error ? error.message : "Sign-out could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  function openEmailDialog() {
    setEmailMode("sign-in");
    setEmailNotice("");
    setEmailError("");
    setEmailDialogOpen(true);
  }

  async function submitEmailAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailNotice("");
    setEmailError("");

    if (emailMode === "sign-up" && password !== confirmPassword) {
      setEmailError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const result = emailMode === "sign-in"
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
          });

      if (result.error) {
        setEmailError(result.error.message);
      } else if (emailMode === "sign-up" && !result.data.session) {
        setEmailNotice("Check your email for a confirmation link to finish creating your account.");
      } else {
        setEmailDialogOpen(false);
        setPassword("");
        setConfirmPassword("");
        setAuthNotice("");
      }
    } catch (error) {
      setEmailError(error instanceof Error ? error.message : "Email authentication could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <span className="auth-loading" aria-label="Checking sign-in status" />;

  if (!supabaseConfigured) {
    return <span className="header-action auth-action auth-unavailable" title={syncMessage}>Sign-in setup required</span>;
  }

  const visibleAuthNotice =
    authNotice ||
    (!user && callbackError
      ? "Google sign-in could not be completed. Check the OAuth setup and try again."
      : "");

  return user ? (
    <div className="workspace-auth">
      <span className="workspace-auth-status" title={syncMessage || user.email || "Signed in"}>
        <span className="auth-status-dot" />
        <span>{user.email?.split("@")[0] ?? "Signed in"}</span>
      </span>
      <button className="header-action auth-action" disabled={busy} onClick={signOut} type="button">Sign out</button>
      {visibleAuthNotice && <span className="auth-feedback" role="status">{visibleAuthNotice}</span>}
    </div>
  ) : (
    <div className="workspace-auth">
      <button className="header-action auth-action" disabled={busy} onClick={signIn} title={syncMessage || undefined} type="button">
        {busy ? "Connecting…" : "Sign in with Google"}
      </button>
      <button aria-label="Sign in with email" className="header-action auth-action email-auth-action" disabled={busy} onClick={openEmailDialog} type="button">
        Email
      </button>
      {visibleAuthNotice && <span className="auth-feedback" role="status">{visibleAuthNotice}</span>}
      {emailDialogOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setEmailDialogOpen(false);
          }}
        >
          <section aria-labelledby="email-auth-title" aria-modal="true" className="price-alert-dialog auth-dialog" role="dialog">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">OBSIDIAN BANK ACCOUNT</p>
                <h2 id="email-auth-title">{emailMode === "sign-in" ? "Sign in with email" : "Create your account"}</h2>
              </div>
              <button
                aria-label="Close email sign-in"
                className="icon-button"
                disabled={busy}
                onClick={() => setEmailDialogOpen(false)}
                type="button"
              >
                ×
              </button>
            </div>
            <form className="auth-form" onSubmit={submitEmailAuth}>
              <label className="form-field" htmlFor="auth-email">
                Email
                <input
                  autoComplete="email"
                  autoFocus
                  id="auth-email"
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  type="email"
                  value={email}
                />
              </label>
              <label className="form-field" htmlFor="auth-password">
                Password
                <input
                  autoComplete={emailMode === "sign-in" ? "current-password" : "new-password"}
                  id="auth-password"
                  minLength={8}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  type="password"
                  value={password}
                />
              </label>
              {emailMode === "sign-up" && (
                <label className="form-field" htmlFor="auth-confirm-password">
                  Confirm password
                  <input
                    autoComplete="new-password"
                    id="auth-confirm-password"
                    minLength={8}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                    type="password"
                    value={confirmPassword}
                  />
                </label>
              )}
              {emailError && <p className="inline-notice" role="alert">{emailError}</p>}
              {emailNotice && <p className="auth-success" role="status">{emailNotice}</p>}
              <button className="button-primary dialog-submit" disabled={busy} type="submit">
                {busy ? "Please wait…" : emailMode === "sign-in" ? "Sign in" : "Create account"}
              </button>
            </form>
            <p className="auth-mode-switch">
              {emailMode === "sign-in" ? "New here?" : "Already have an account?"}{" "}
              <button
                disabled={busy}
                onClick={() => {
                  setEmailMode(emailMode === "sign-in" ? "sign-up" : "sign-in");
                  setEmailNotice("");
                  setEmailError("");
                  setConfirmPassword("");
                }}
                type="button"
              >
                {emailMode === "sign-in" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </section>
        </div>
      )}
    </div>
  );
}