import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="text-sm font-semibold uppercase tracking-widest text-zinc-400">Booking Engine</div>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl">Online booking for every business.</h1>
      <p className="mt-4 max-w-xl text-lg text-zinc-600">
        Appointments and rentals with real-time availability, no double bookings, automatic emails and a dashboard for owners.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/admin" className="inline-flex h-11 items-center rounded-lg bg-zinc-900 px-5 font-semibold text-white hover:bg-zinc-800">Business login</Link>
      </div>
    </main>
  );
}
