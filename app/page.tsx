import Link from "next/link";

export default function Home() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-blue-50 via-green-50 to-orange-50 font-sans dark:from-blue-950 dark:via-green-950 dark:to-orange-950">
      {/* Decorative globe/world map elements */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute left-10 top-20 text-6xl">🌍</div>
        <div className="absolute right-20 top-40 text-5xl">🗺️</div>
        <div className="absolute left-1/4 bottom-32 text-4xl">✈️</div>
        <div className="absolute right-1/4 bottom-20 text-5xl">🧳</div>
        <div className="absolute left-1/2 top-1/2 text-6xl">🌎</div>
      </div>
      
      <main className="relative z-10 flex min-h-screen w-full max-w-3xl flex-col items-center justify-center gap-8 px-16 py-32 text-center">
        <div className="flex flex-col gap-6">
          <div className="mb-4 text-7xl">🌍</div>
          <h1 className="text-5xl font-bold leading-tight tracking-tight bg-gradient-to-r from-blue-600 via-green-600 to-orange-600 bg-clip-text text-transparent dark:from-blue-400 dark:via-green-400 dark:to-orange-400">
            Naming of Flags Quiz
          </h1>
          <p className="max-w-md text-lg leading-8 text-zinc-700 dark:text-zinc-300">
            Test your knowledge of world flags! Each participant gets 20 random flag questions and progresses at their own pace. Compete in real-time with participants from around the globe.
          </p>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Link
            href="/host"
            className="group flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 px-8 text-base font-medium text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl dark:from-blue-500 dark:to-blue-600 sm:w-auto"
          >
            <span>🗺️</span>
            <span>Start as Host</span>
          </Link>
          <div className="flex h-12 items-center justify-center text-zinc-600 dark:text-zinc-400">
            or
          </div>
          <Link
            href="/join"
            className="group flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-blue-600 bg-white px-8 text-base font-medium text-blue-600 transition-all hover:scale-105 hover:bg-blue-50 dark:border-blue-400 dark:bg-zinc-900 dark:text-blue-400 dark:hover:bg-zinc-800 sm:w-auto"
          >
            <span>✈️</span>
            <span>Join with a code</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
