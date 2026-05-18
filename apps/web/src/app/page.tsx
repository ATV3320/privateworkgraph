import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-16">
      <section className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div>
          <p className="mb-4 inline-block border-2 border-ink bg-clay px-3 py-1 text-sm font-black uppercase tracking-[0.25em]">
            Confidential Credentials
          </p>
          <h1 className="max-w-4xl text-5xl font-black leading-none tracking-tight sm:text-7xl">
            Private work credentials for freelancers.
          </h1>
          <p className="mt-6 max-w-2xl text-xl font-medium leading-8 text-moss">
            Create encrypted work agreements, complete verified milestones, and prove work history without revealing salary or sensitive client terms.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/app/client/create" className="border-2 border-ink bg-mint px-5 py-3 font-black shadow-brutal transition hover:-translate-y-1">
              Create Agreement
            </Link>
            <Link href="/app" className="border-2 border-ink bg-bone px-5 py-3 font-black shadow-brutal transition hover:-translate-y-1">
              Open App
            </Link>
          </div>
        </div>
        <div className="border-2 border-ink bg-moss p-6 text-bone shadow-brutal">
          <h2 className="text-2xl font-black">What stays private?</h2>
          <div className="mt-6 space-y-4 text-lg">
            <p><strong className="text-mint">Encrypted:</strong> milestone amount and freelancer total earned.</p>
            <p><strong className="text-mint">Public:</strong> agreement status, participants, escrow funding state, completed work count.</p>
            <p><strong className="text-mint">Credential layer:</strong> private amounts stay encrypted while status and escrow movements remain auditable.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
