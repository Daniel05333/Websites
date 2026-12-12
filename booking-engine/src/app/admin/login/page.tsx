import { redirect } from "next/navigation";
import { currentMember } from "@/lib/auth/session";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await currentMember()) redirect("/admin");
  return (
    <main className="grid min-h-screen place-items-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto grid size-11 place-items-center rounded-xl bg-zinc-900 text-white">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18M8 14h3" /></svg>
          </div>
          <h1 className="mt-4 text-xl font-semibold tracking-tight">Sign in to your dashboard</h1>
          <p className="mt-1 text-sm text-zinc-500">Manage bookings, availability and your team.</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
