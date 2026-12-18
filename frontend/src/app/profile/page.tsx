import { Navbar } from "@/components/navbar";
import { ProfileForm } from "@/components/profile-form";

export default function ProfilePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
        {/* Compact rounded profile banner */}
        <section
          className="relative isolate flex min-h-[110px] items-center overflow-hidden rounded-2xl px-6 py-5 text-white sm:px-8"
          style={{
            background:
              "linear-gradient(115deg, #5a0d0d 0%, #7a1414 65%, #96391c 100%)",
          }}
        >
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-secondary/20 blur-3xl" />

          <svg
            className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
            viewBox="0 0 1200 180"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 160 C300 180 450 80 700 110 C950 150 1050 50 1200 70 L1200 180 L0 180 Z"
              fill="white"
              fillOpacity="0.06"
            />
          </svg>

          <div className="relative">
            <h1 className="t-hero text-2xl sm:text-3xl">
              My profile
            </h1>

            <p className="t-promo mt-1 text-sm text-secondary sm:text-base">
              Your account details
            </p>
          </div>

          <svg
            viewBox="0 0 120 120"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
            className="pointer-events-none absolute right-8 top-1/2 hidden h-20 w-20 -translate-y-1/2 text-secondary/25 sm:block"
          >
            <circle cx="60" cy="60" r="53" />
            <circle cx="60" cy="43" r="17" />
            <path d="M27 94c0-18 15-30 33-30s33 12 33 30" />
          </svg>
        </section>

        <div className="mt-5">
          <ProfileForm />
        </div>
      </main>

      <footer className="bg-primary px-6 py-4 text-center text-sm text-primary-foreground/70">
        <span className="t-brand text-secondary">
          PaddlerGo
        </span>
        {" · Food ordering for the campus"}
      </footer>
    </div>
  );
}