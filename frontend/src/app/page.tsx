"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Utensils } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { exampleCanteens, exampleDishes } from "@/lib/menu-data";
import { useAuth } from "@/components/auth-provider";
import { useMenu } from "@/components/menu-provider";
import "./home.css";

// Only the photographs from the supplied artwork are used. All navigation,
// copy, card content and prices are rendered independently.
const photos = "/images/home-photos.png";
const canteenPhotos: Record<number, string> = {
  1: "221 498 413 135",
  2: "677 498 400 135",
  3: "1119 498 405 135",
};

function BannerArtwork() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1745 440"
      preserveAspectRatio="none"
      className="pg-home-artwork"
    >
      <defs>
        <clipPath id="home-plate">
          <path d="M800 365 C869 299 927 156 1040 66 H1710 V436 H800 Z" />
        </clipPath>
        <linearGradient id="home-gold" x1="0" y1="1" x2="1" y2="0">
          <stop stopColor="#e59310" />
          <stop offset=".5" stopColor="#ffca10" />
          <stop offset="1" stopColor="#ef9d0d" />
        </linearGradient>
      </defs>
      <image href={photos} width="1745" height="901" clipPath="url(#home-plate)" />
      <path
        d="M689 382 C978 227 836 106 1137 -5"
        fill="none" stroke="url(#home-gold)" strokeWidth="18"
      />
      <path
        d="M0 362 C173 333 254 406 529 375 S922 391 1148 426 Q1563 487 1745 214 V441 H0Z"
        fill="var(--background)"
      />
    </svg>
  );
}

export default function Home() {
  const { user, ready } = useAuth();
  const { canteens: records, items, loading, error } = useMenu();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const updateHeader = () => setScrolled(window.scrollY > 0);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  const canteens = user ? records.filter((c) => c.active) : exampleCanteens;
  const dishes = user
    ? items.filter((m) => m.available && canteens.some((c) => c.id === m.canteenId)).slice(0, 3)
    : exampleDishes.filter((m) => [1, 2, 6].includes(m.id));

  return (
    <div className="pg-home" data-guest={!user} data-scrolled={scrolled}>
      <Navbar />
      <section className="pg-home-hero">
        <BannerArtwork />
        <div className="pg-home-container">
          <p className="t-promo">Hungry? Skip the line.</p>
          <h1 className="t-hero">Paddler<span>Go</span></h1>
          <p className="pg-home-intro">
            Order from your favorite campus canteens and have a student runner
            deliver it to your building or room.
          </p>
          <div className="pg-home-actions">
            <Link href="/menu" className="pg-home-primary">Order now</Link>
            <Link href={user ? "/dashboard" : "/login"} className="pg-home-outline">
              {user ? "Dashboard" : "Sign in"}
            </Link>
          </div>
        </div>
      </section>

      <main className="pg-home-container">
        {!ready || loading ? <p role="status">Loading menu…</p> : error ? <p role="alert">{error}</p> : (
          <>
            <section>
              <h2>Campus canteens</h2>
              {!user && <p>Sample menu. Sign in to see current canteens, prices and availability.</p>}
              {!canteens.length && <p>No active canteens available.</p>}
              <div className="pg-home-grid">
                {canteens.map((canteen) => (
                  <article key={canteen.id} className="pg-home-card">
                    <div className="pg-home-cover">
                      {!user && canteenPhotos[canteen.id] ? (
                        <svg aria-hidden="true" viewBox={canteenPhotos[canteen.id]} preserveAspectRatio="none">
                          <image href={photos} width="1745" height="901" />
                        </svg>
                      ) : canteen.logo ? (
                        <Image src={canteen.logo} alt="" fill unoptimized className="object-contain p-2" />
                      ) : (
                        <span className="t-hero text-4xl">{canteen.name.slice(0, 1)}</span>
                      )}
                    </div>
                    <div className="pg-home-details">
                      <h3>{canteen.name}</h3>
                      <p>{canteen.note}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section>
              <h2>Featured dishes</h2>
              <p className="t-promo">{user ? "Available now" : "Sample selection"}</p>
              <div className="pg-home-grid">
                {dishes.map((dish) => (
                  <article key={dish.id} className="pg-home-card">
                    <div className="pg-home-dish-photo">
                      {dish.image ? (
                        <Image src={dish.image} alt={dish.name} fill unoptimized className="object-cover" />
                      ) : (
                        <Utensils size={40} aria-hidden="true" />
                      )}
                    </div>
                    <div className="pg-home-details">
                      <h3>{dish.name}</h3>
                      <p>{dish.desc}</p>
                      <div className="pg-home-price-row">
                        <span className="t-price">₱{dish.price}</span>
                        <Link
                          href={user ? "/menu?q=" + encodeURIComponent(dish.name) : "/login"}
                          className="pg-home-primary"
                        >
                          {user ? "View menu" : "Sign in to order"}
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
