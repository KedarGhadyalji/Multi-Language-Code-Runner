"use client";

import { useState, type FormEvent } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import { LogOut, Pencil, ShieldCheck } from "lucide-react";

const joined = new Intl.DateTimeFormat(undefined, { dateStyle: "long" });

export default function AccountCard() {
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  if (!user) return null;

  const email = user.primaryEmailAddress?.emailAddress;
  const name = user.fullName || email || "Your account";

  function startEditing() {
    setFirstName(user!.firstName ?? "");
    setLastName(user!.lastName ?? "");
    setError("");
    setEditing(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await user!.update({ firstName: firstName.trim(), lastName: lastName.trim() });
      setEditing(false);
    } catch (e) {
      console.error("Could not update the name:", e);
      setError("Couldn't save your name. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="account-title" className="panel p-6">
      <div className="flex items-center gap-4">
        {/* A plain img: the avatar is already a small image served by Clerk's CDN. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={user.imageUrl} alt="" width={72} height={72} className="size-18 rounded-full border border-line" />
        <div className="min-w-0">
          <h2 id="account-title" className="display wrap-break-word text-2xl text-ink">
            {name}
          </h2>
          {email && <p className="break-all text-muted">{email}</p>}
          {user.createdAt && (
            <p className="text-sm text-muted">Member since {joined.format(user.createdAt)}</p>
          )}
        </div>
      </div>

      {editing ? (
        <form onSubmit={save} className="mt-5 grid gap-3">
          <label className="grid gap-1 text-sm font-semibold text-ink">
            First name
            <input className="field" value={firstName} maxLength={50} autoComplete="given-name" onChange={(e) => setFirstName(e.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-semibold text-ink">
            Last name
            <input className="field" value={lastName} maxLength={50} autoComplete="family-name" onChange={(e) => setLastName(e.target.value)} />
          </label>
          {error && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? "Saving..." : "Save name"}
            </button>
            <button type="button" disabled={saving} onClick={() => setEditing(false)} className="btn btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={startEditing} className="btn btn-secondary">
            <Pencil className="size-4" aria-hidden="true" /> Edit name
          </button>
          {/* Passwords, email changes and account deletion stay with Clerk, which secures them. */}
          <button onClick={() => openUserProfile()} className="btn btn-secondary">
            <ShieldCheck className="size-4" aria-hidden="true" /> Password and security
          </button>
          <button onClick={() => signOut({ redirectUrl: "/" })} className="btn btn-secondary">
            <LogOut className="size-4" aria-hidden="true" /> Sign out
          </button>
          <p className="w-full text-sm text-muted">
            To delete your account and run history, open Password and security.
          </p>
        </div>
      )}
    </section>
  );
}
