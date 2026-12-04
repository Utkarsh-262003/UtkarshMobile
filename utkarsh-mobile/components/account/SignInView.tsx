"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAppState, useHydrated } from "@/lib/store";
import { signIn, signInDemo, signOut } from "@/lib/actions";
import { TEST } from "@/lib/data/test-values";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Feedback";
import { Dialog } from "@/components/ui/Dialog";
import { safeNext } from "./nav";
import s from "./SignInView.module.css";

/**
 * Sample details for the "create an account" form. Kept here because TEST (lib/data/test-values)
 * only has the seeded test account, and signing up with that email opens the seeded account.
 */
const NEW_ACCOUNT = { name: "Riley Morgan", email: "riley@example.com", password: "demo1234" } as const;

type Errors = Partial<Record<"email" | "password" | "name", string>>;

function splitError(message: string): Errors {
  return message.toLowerCase().includes("email") ? { email: message } : { password: message };
}

export function SignInView() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const state = useAppState();
  const hydrated = useHydrated();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newErrors, setNewErrors] = useState<Errors>({});

  const [forgotOpen, setForgotOpen] = useState(false);
  /** Set once a sign-in succeeds, so the page never shows the "already signed in" panel on the way out. */
  const [leaving, setLeaving] = useState(false);

  const destination = next ?? "/account";

  function go() {
    setLeaving(true);
    router.push(destination);
  }

  function signInWithTestAccount() {
    setForgotOpen(false);
    signInDemo();
    go();
  }

  function onSignIn(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!email.trim()) return setErrors({ email: "Enter the email you signed up with." });
    if (!password) return setErrors({ password: "Enter your password." });
    const res = signIn(email, password);
    if (!res.ok) {
      setErrors(splitError(res.message));
      setFormError(res.message);
      return;
    }
    setErrors({});
    go();
  }

  function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return setNewErrors({ name: "Add your name so we know what to call you." });
    const res = signIn(newEmail, newPassword, newName);
    if (!res.ok) return setNewErrors(splitError(res.message));
    setNewErrors({});
    go();
  }

  if (!hydrated) {
    return <div className={s.placeholder} aria-busy="true" aria-label="Loading" />;
  }

  if (leaving) {
    return (
      <div className={s.status} role="status">
        <p className="label">Signed in</p>
        <p className={s.statusTitle}>Opening {destination === "/account" ? "your account" : "your page"}…</p>
      </div>
    );
  }

  if (state.user) {
    const user = state.user;
    return (
      <div className={s.signedIn}>
        <p className="label">Already signed in</p>
        <h2 className={s.signedTitle}>Signed in as {user.name}.</h2>
        <p className={s.signedEmail}>{user.email}</p>
        <div className={s.actions}>
          <Button href="/account" iconEnd="arrowRight">
            Go to my account
          </Button>
          {next && next !== "/account" && (
            <Button href={next} variant="quiet">
              Continue where you were
            </Button>
          )}
          <Button variant="quiet" onClick={() => signOut()}>
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={s.split}>
        <div className={s.main}>
          <div className={s.fast}>
            <div className={s.fastText}>
              <p className="label">Quickest way in</p>
              <p className={s.fastTitle}>Use the test account</p>
              <p className={s.fastDetail}>
                Signs in as {TEST.account.name} with two sample lines, a few payments and receipts ready to look at.
              </p>
            </div>
            <Button id="use-test-account" variant="wine" size="lg" icon="user" onClick={signInWithTestAccount}>
              Use the test account
            </Button>
          </div>

          <p className={s.or}>
            <span>or sign in with email</span>
          </p>

          <form className={s.form} onSubmit={onSignIn} noValidate>
            <TextField
              id="signin-email"
              label="Email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              testValue={{ value: TEST.account.email, onUse: setEmail }}
            />
            <TextField
              id="signin-password"
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              testValue={{ value: TEST.account.password, onUse: setPassword }}
            />
            {formError && !errors.email && !errors.password && <Notice tone="error">{formError}</Notice>}
            <div className={s.submitRow}>
              <Button type="submit" size="lg" iconEnd="arrowRight">
                Sign in
              </Button>
              <button type="button" className={s.textBtn} onClick={() => setForgotOpen(true)}>
                Forgot password?
              </button>
            </div>
          </form>
          {next && (
            <p className={s.nextNote}>
              After signing in you&rsquo;ll go to <span className="mono">{next}</span>.
            </p>
          )}
        </div>

        <aside className={s.side} aria-labelledby="new-here">
          <p className="label">New here?</p>
          <h2 id="new-here" className={s.sideTitle}>
            Create an account.
          </h2>
          <p className={s.sideText}>An account keeps your lines, receipts and orders together. You only need a name, an email and a password.</p>
          <form className={s.form} onSubmit={onCreate} noValidate>
            <TextField
              id="new-name"
              label="Your name"
              autoComplete="name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              error={newErrors.name}
              testValue={{ value: NEW_ACCOUNT.name, onUse: setNewName }}
            />
            <TextField
              id="new-email"
              label="Email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              error={newErrors.email}
              testValue={{ value: NEW_ACCOUNT.email, onUse: setNewEmail }}
            />
            <TextField
              id="new-password"
              label="Password"
              type="password"
              autoComplete="new-password"
              hint="At least 4 characters in this demo."
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={newErrors.password}
              testValue={{ value: NEW_ACCOUNT.password, onUse: setNewPassword }}
            />
            <Button id="create-account" type="submit" variant="secondary" fullWidth>
              Create account
            </Button>
          </form>
          <p className={s.plansNote}>
            Still choosing?{" "}
            <Link href="/plans" className={s.link}>
              Compare the plans
            </Link>
          </p>
        </aside>
      </div>

      <Dialog
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Forgot your password?"
        footer={
          <>
            <Button variant="quiet" onClick={() => setForgotOpen(false)}>
              Close
            </Button>
            <Button id="dialog-test-account" onClick={signInWithTestAccount}>
              Use the test account
            </Button>
          </>
        }
      >
        <p className={s.dialogText}>
          This is a demo, so there is no password to reset and no email will be sent. Any email address with a password of 4 or more characters signs in.
        </p>
        <p className={s.dialogText}>
          To see an account with lines already on it, use the test account: <span className={s.code}>{TEST.account.email}</span> /{" "}
          <span className={s.code}>{TEST.account.password}</span>.
        </p>
      </Dialog>
    </>
  );
}
