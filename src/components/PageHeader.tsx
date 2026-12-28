// The dark area at the top of every page: a title, one sentence and key figures.
export function PageHeader({
  title,
  text,
  figures = [],
  children,
}: {
  title: string;
  text: string;
  figures?: { value: string; label: string }[];
  children?: React.ReactNode;
}) {
  return (
    <header className="heat rounded-3xl border border-white/10 backdrop-blur-lg [--heat-base:rgb(28_19_38/0.75)] px-5 py-7 text-white sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h1 className="title max-w-2xl">{title}</h1>
          <p className="mt-2 max-w-xl text-mist">{text}</p>
        </div>
        {figures.length > 0 && (
          <dl className="flex flex-wrap gap-x-8 gap-y-3">
            {figures.map((figure) => (
              <div key={figure.label} className="flex flex-col-reverse">
                <dt className="text-sm text-mist">{figure.label}</dt>
                <dd className="font-display text-2xl font-semibold tracking-tight text-glow">
                  {figure.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {children}
    </header>
  );
}
