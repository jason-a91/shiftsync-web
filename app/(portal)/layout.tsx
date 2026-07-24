import { redirect } from "next/navigation";
import SignOutButton from "@/components/SignOutButton";
import { createClient } from "@/lib/supabase/server";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col">
      <header className="flex items-center justify-between border-b p-4">
        <div className="text-lg font-semibold">ShiftSync</div>
        <SignOutButton />
      </header>
      <main className="flex-1 p-4">{children}</main>
      <nav className="flex justify-around border-t p-3 text-sm">
        <a href="/portal">Home</a>
        <a href="/my-id">My ID</a>
        <a href="/history">History</a>
      </nav>
    </div>
  );
}
