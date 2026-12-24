"use client";

import { UserButton, Show, SignInButton } from "@clerk/nextjs";
import { History } from "lucide-react";

function HeaderProfileBtn() {
  return (
    <div className="flex items-center">
      {/* Renders only when the user is authenticated */}
      <Show when="signed-in">
        <UserButton>
          <UserButton.MenuItems>
            <UserButton.Link
              label="Run history"
              labelIcon={<History className="size-4" />}
              href="/history"
            />
          </UserButton.MenuItems>
        </UserButton>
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
