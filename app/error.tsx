"use client";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 py-24 text-center">
      <p className="text-lg font-bold text-[#06373b]">
        Couldn&apos;t load games right now.
      </p>
      <button
        type="button"
        onClick={reset}
        className="cursor-pointer rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700"
      >
        Try again
      </button>
    </main>
  );
}
