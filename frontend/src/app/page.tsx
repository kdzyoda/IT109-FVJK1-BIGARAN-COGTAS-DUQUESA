/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { canteens as allCanteens, menuItems } from "@/lib/menu-data";

const canteens = allCanteens.filter((c) => c.active);

// Popular dishes come from the shared menu data (1 = Chicken Adobo Rice, 2 = Pork Sisig, 6 = Iced Calamansi Juice)
const POPULAR_IDS = [1, 2, 6];
const dishes = menuItems.filter((m) => POPULAR_IDS.includes(m.id));

// "Main Canteen Grill" -> "MC" (used only when a canteen has no logo)
function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

export default function Home() {
  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="bg-primary px-6 py-20 text-primary-foreground">
        <div className="mx-auto max-w-6xl space-y-5">
          <p className="t-promo text-lg text-secondary">Hungry? Skip the line.</p>
          <h1 className="t-hero text-5xl md:text-6xl">PaddlerGo</h1>
          <p className="t-desc max-w-xl text-primary-foreground/80">
            Order from your favorite campus canteens and have a student runner
            deliver it to your building or room for just ₱5–₱10.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/menu" className={buttonVariants({ variant: "secondary", size: "lg" })}>
              Order now
            </Link>
            <Link
              href="/login"
              className={buttonVariants({ variant: "outline", size: "lg" }) + " border-secondary bg-transparent text-secondary hover:bg-secondary/10"}
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-14 px-6 py-14">
        <section>
          <h2 className="t-section text-3xl text-primary">Campus canteens</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {canteens.map((c) => (
              <Card key={c.id}>
                <CardContent className="space-y-1 pt-6">
                  <div className="grid place-items-center">
                    {c.logo ? (
                      <img
                        src={c.logo}
                        alt={`${c.name} logo`}
                        loading="lazy"
                        className="h-40 w-40 object-contain"
                      />
                    ) : (
                      <div
                        className="grid h-40 w-40 place-items-center rounded-full"
                        style={{ background: "linear-gradient(135deg, #5a0d0d 0%, #7a1414 100%)" }}
                      >
                        <span className="t-brand text-4xl text-secondary">{initials(c.name)}</span>
                      </div>
                    )}
                  </div>
                  <h3 className="t-food pt-3 text-lg">{c.name}</h3>
                  <p className="t-desc text-sm text-muted-foreground">{c.note}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <h2 className="t-section text-3xl text-primary">Popular dishes</h2>
          <p className="t-promo mt-1 text-primary/80">Student favorites</p>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {dishes.map((d) => (
              <Card key={d.id}>
                <CardContent className="space-y-1 pt-6">
                  <div className="relative aspect-6/5 overflow-hidden rounded-lg bg-muted">
                    <span className="absolute inset-0 grid place-items-center text-4xl">🍽️</span>
                    {d.image && (
                      <img
                        src={d.image}
                        alt={d.name}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <h3 className="t-food pt-3 text-lg">{d.name}</h3>
                  <p className="t-desc text-sm text-muted-foreground">{d.desc}</p>
                  <div className="flex items-center justify-between pt-3">
                    <span className="t-price text-xl text-primary">₱{d.price}</span>
                    <Link href="/menu" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                      Add to order
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}