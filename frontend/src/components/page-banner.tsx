export function PageBanner({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <section
      className="relative w-full overflow-hidden text-white"
      style={{
        background:
          "linear-gradient(115deg, #5a0d0d 0%, #7a1414 65%, #96391c 100%)",
      }}
    >
      {/* BACKGROUND GLOW */}
      <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-[#f9a825]/20 blur-3xl" />

      {/* BACKGROUND WAVE */}
      <svg
        className="pointer-events-none absolute bottom-0 left-0 h-full w-full"
        viewBox="0 0 1440 180"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 180 C300 180 480 150 700 95 C950 25 1120 190 1440 75 L1440 180 Z"
          fill="#ffffff"
          fillOpacity="0.035"
        />
      </svg>

      {/* FIXED HEADER DIMENSIONS */}
      <div className="relative mx-auto flex h-35 w-full max-w-7xl flex-col justify-center px-4 sm:h-40 sm:px-8">
        <h1 className="t-hero text-3xl leading-tight text-white sm:text-4xl">
          {title}
        </h1>

        <p className="t-promo mt-2 text-sm text-[#f9a825] sm:text-lg">
          {subtitle}
        </p>
      </div>
    </section>
  );
}