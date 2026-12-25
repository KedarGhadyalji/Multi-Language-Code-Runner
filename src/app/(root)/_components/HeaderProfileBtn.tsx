"use client";

import Link from "next/link";
import { Show, SignInButton, useUser } from "@clerk/nextjs";
import { UserRound } from "lucide-react";

function HeaderProfileBtn() {
  const { user } = useUser();

  return (
    <div className="flex items-center">
      {/* Renders only when the user is authenticated */}
      <Show when="signed-in">
        <Link href="/profile" aria-label="Your profile" title="Your profile" className="grid size-11 place-items-center rounded-full">
          {user ? (
            // A plain img: the avatar is already a small image served by Clerk's CDN.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.imageUrl} alt="" width={36} height={36} className="size-9 rounded-full border border-line" />
          ) : (
            <UserRound className="size-5" aria-hidden="true" />
          )}
        </Link>
      </Show>

      {/* Renders only when the user is logged out */}
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button className="btn btn-primary">Sign in</button>
        </SignInButton>
      </Show>
    </div>
  );
}

export default HeaderProfileBtn;
