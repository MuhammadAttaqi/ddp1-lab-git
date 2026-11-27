export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-8 sm:px-6" aria-busy="true" aria-label="Memuat matkul">
      <div className="h-4 w-28 rounded bg-sunken" />
      <div className="mt-6 h-4 w-24 rounded bg-sunken" />
      <div className="mt-3 h-10 w-2/3 rounded bg-sunken" />
      <div className="mt-5 flex gap-2">
        <div className="h-7 w-16 rounded bg-sunken" />
        <div className="h-7 w-28 rounded bg-sunken" />
        <div className="h-7 w-20 rounded-full bg-sunken" />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-4">
          <div className="h-5 w-full max-w-prose rounded bg-sunken" />
          <div className="h-5 w-4/5 rounded bg-sunken" />
          <div className="h-40 rounded-2xl bg-sunken" />
          <div className="h-40 rounded-2xl bg-sunken" />
        </div>
        <div className="h-96 rounded-2xl bg-sunken" />
      </div>
    </div>
  );
}
