import { auth } from "@clerk/nextjs/server";
import Landing from "./_components/Landing";
import Workspace from "./_components/Workspace";

// Decided on the server, so a visitor sees the landing page as soon as the HTML arrives instead
// of after the Clerk script has loaded in the browser.
export default async function Home() {
  const { userId } = await auth();
  return userId ? <Workspace /> : <Landing />;
}
