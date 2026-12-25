import type { Metadata } from "next";
import ProfileClient from "./_components/ProfileClient";

export const metadata: Metadata = {
  title: "Your profile - Multi-Language Code Runner",
  description: "Your account and run statistics.",
};

export default function ProfilePage() {
  return <ProfileClient />;
}
