"use client";

import React, { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  createBooking,
  getAvailability,
  type PublicBooking,
} from "./booking-actions";
import { roomOptions, roomsForPackage, type TierName } from "@/lib/booking-config";

type IconName =
  | "arrow"
  | "calendar"
  | "check"
  | "chevron"
  | "clock"
  | "gamepad"
  | "menu"
  | "music"
  | "pin"
  | "play"
  | "snow"
  | "sofa"
  | "sparkles"
  | "store"
  | "tv"
  | "users"
  | "x"
  | "zap";

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    gamepad: (
      <>
        <path d="M6.5 7h11a4 4 0 0 1 3.8 5.2l-1.4 4.4a2.5 2.5 0 0 1-4.1 1.1L14 16h-4l-1.8 1.7a2.5 2.5 0 0 1-4.1-1.1l-1.4-4.4A4 4 0 0 1 6.5 7Z" />
        <path d="M7 10v4M5 12h4M16 11h.01M18 13h.01" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </>
    ),
    music: (
      <>
        <path d="M9 18V5l10-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="16" cy="16" r="3" />
      </>
    ),
    pin: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    play: <path d="m9 7 8 5-8 5V7Z" />,
    snow: (
      <>
        <path d="M12 2v20M4.2 6.5l15.6 11M4.2 17.5l15.6-11M8 4l4 3 4-3M8 20l4-3 4 3" />
      </>
    ),
    sofa: (
      <>
        <path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" />
        <path d="M4 10a2 2 0 0 0-2 2v5h20v-5a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-2-2ZM4 17v2M20 17v2" />
      </>
    ),
    sparkles: (
      <>
        <path d="m12 3 1.4 3.6L17 8l-3.6 1.4L12 13l-1.4-3.6L7 8l3.6-1.4L12 3ZM19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14ZM5 13l1 2.5L8.5 17 6 18l-1 2.5L4 18l-2.5-1L4 15.5 5 13Z" />
      </>
    ),
    store: (
      <>
        <path d="M4 10v10h16V10M3 4h18l-1 6a3 3 0 0 1-5 1 3 3 0 0 1-6 0 3 3 0 0 1-5-1L3 4Z" />
        <path d="M9 20v-6h6v6" />
      </>
    ),
    tv: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m8 2 4 3 4-3" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
      </>
    ),
    x: (
      <>
        <path d="m6 6 12 12M18 6 6 18" />
      </>
    ),
    zap: <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function PlayStationLogo() {
  return (
    <svg className="marquee-logo" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8.984 2.596v17.547l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.18.76.814.76 1.505v5.875c2.441 1.193 4.362-.002 4.362-3.152 0-3.237-1.126-4.675-4.438-5.827-1.307-.448-3.728-1.186-5.39-1.502zm4.656 16.241l6.296-2.275c.715-.258.826-.625.246-.818-.586-.192-1.637-.139-2.357.123l-4.205 1.5V14.98l.24-.085s1.201-.42 2.913-.615c1.696-.18 3.785.03 5.437.661 1.848.601 2.04 1.472 1.576 2.072-.465.6-1.622 1.036-1.622 1.036l-8.544 3.107V18.86zM1.807 18.6c-1.9-.545-2.214-1.668-1.352-2.32.801-.586 2.16-1.052 2.16-1.052l5.615-2.013v2.313L4.205 17c-.705.271-.825.632-.239.826.586.195 1.637.15 2.343-.12L8.247 17v2.074c-.12.03-.256.044-.39.073-1.939.331-3.996.196-6.038-.479z" />
    </svg>
  );
}

function NetflixLogo() {
  return (
    <svg className="marquee-logo" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="m5.398 0 8.348 23.602c2.346.059 4.856.398 4.856.398L10.113 0H5.398zm8.489 0v9.172l4.715 13.33V0h-4.715zM5.398 1.5V24c1.873-.225 2.81-.312 4.715-.398V14.83L5.398 1.5z" />
    </svg>
  );
}

function MicLogo() {
  return (
    <svg className="marquee-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0M12 19v3" />
    </svg>
  );
}

function SnackLogo() {
  return (
    <svg className="marquee-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 8h12l-1.5 12h-9L6 8Z" />
      <path d="M6 8a3 3 0 0 1 6-2 3 3 0 0 1 6 2M10 12v4M14 12v4" />
    </svg>
  );
}

function CountUp({ target, pad = 0, suffix = "" }: { target: number; pad?: number; suffix?: string }) {
  const ref = React.useRef<HTMLElement>(null);
  const [value, setValue] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const duration = 1400;
        const tick = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setValue(Math.round(target * eased));
          if (progress < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [target]);
  return (
    <strong ref={ref}>
      {String(value).padStart(pad, "0")}
      {suffix}
    </strong>
  );
}

function VisualEffects() {
  useEffect(() => {
    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    document.body.appendChild(glow);
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
        glow.style.opacity = "1";
      });
    };
    const leave = () => {
      glow.style.opacity = "0";
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);

    const targets = document.querySelectorAll(
      "main .section, main .marquee, main .cta-section",
    );
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 },
    );
    targets.forEach((el) => {
      el.classList.add("reveal");
      observer.observe(el);
    });
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      observer.disconnect();
      glow.remove();
    };
  }, []);
  return null;
}

const packages = [
  {
    id: "regular-ps3",
    tier: "Reguler",
    console: "PlayStation 3",
    price: 6000,
    units: 3,
    note: "Pilihan hemat untuk mabar santai.",
    icon: "gamepad" as IconName,
  },
  {
    id: "regular-ps4",
    tier: "Reguler",
    console: "PlayStation 4",
    price: 8000,
    units: 3,
    note: "Game lebih baru, tetap ramah kantong.",
    icon: "gamepad" as IconName,
  },
  {
    id: "extra-ps3",
    tier: "Extra",
    console: "PlayStation 3",
    price: 8000,
    units: 1,
    note: "1 unit PS3 di ruang Extra.",
    icon: "sofa" as IconName,
  },
  {
    id: "extra-ps4",
    tier: "Extra",
    console: "PlayStation 4",
    price: 10000,
    units: 1,
    note: "1 unit PS4 di ruang Extra.",
    icon: "sofa" as IconName,
  },
  {
    id: "deluxe-ps3",
    tier: "Deluxe",
    console: "PlayStation 3",
    price: 12000,
    units: 2,
    note: "Bisa dipadukan dengan Netflix atau karaoke.",
    icon: "sparkles" as IconName,
  },
  {
    id: "deluxe-ps4",
    tier: "Deluxe",
    console: "PlayStation 4",
    price: 14000,
    units: 2,
    note: "Bisa dipadukan dengan Netflix atau karaoke.",
    icon: "sparkles" as IconName,
  },
  {
    id: "suite-ps5",
    tier: "Suite",
    console: "PlayStation 5",
    price: 20000,
    units: 1,
    note: "PS5, Netflix, atau karaoke. Semua layanan Suite Rp20.000/jam.",
    icon: "zap" as IconName,
  },
];

const tierDescriptions = [
  {
    name: "Reguler",
    facilities: ["Area luar dengan kipas angin", "Kursi sofa · 6 TV", "Kapasitas 6 bilik"],
    color: "mint",
  },
  {
    name: "Extra",
    facilities: ["1 ruangan dengan 2 TV", "Kapasitas 2 bilik"],
    color: "cyan",
  },
  {
    name: "Deluxe",
    facilities: ["4 ruangan · 1 TV per ruangan", "Netflix dan karaoke tersedia", "Kapasitas 4 bilik"],
    color: "purple",
  },
  {
    name: "Suite",
    facilities: ["1 ruangan lebih luas dengan AC", "1 TV berukuran lebih besar", "Kapasitas 1 bilik eksklusif"],
    color: "pink",
  },
];

const deluxeEntertainment = [
  ["Netflix saja", "Rp10.000"],
  ["Karaoke saja", "Rp15.000"],
  ["PS + Netflix", "Sama seperti tarif PS"],
  ["PS + karaoke", "Rp15.000"],
  ["Netflix + karaoke", "Rp15.000"],
  ["PS + Netflix + karaoke", "Rp15.000"],
];

const stationAddress = "Jl. Munginsidi No. 29, Payaman, Nganjuk";
const mapQuery = encodeURIComponent(`Dragon Station, ${stationAddress}`);

const toDateInput = (value: Date) => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const today = toDateInput(new Date());

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  });

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("deluxe-ps4");
  const [duration, setDuration] = useState<number>(2);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("19:00");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [bookingCode, setBookingCode] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("deluxe-ps4-1");
  const [activeTier, setActiveTier] = useState<TierName>("Deluxe");
  const [availability, setAvailability] = useState<PublicBooking[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [bookingPending, setBookingPending] = useState(false);
  const [bookingError, setBookingError] = useState("");

  const selected = useMemo(
    () => packages.find((item) => item.id === selectedId) ?? packages[0],
    [selectedId],
  );
  const total = selected.price * duration;
  const packageRooms = useMemo(() => roomsForPackage(selectedId), [selectedId]);
  const visibleRooms = useMemo(
    () => roomOptions.filter((room) => room.tier === activeTier),
    [activeTier],
  );
  const dateChoices = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const next = new Date();
        next.setDate(next.getDate() + index);
        return toDateInput(next);
      }),
    [],
  );

  const refreshAvailability = useCallback(async () => {
    setAvailabilityLoading(true);
    try {
      setAvailability(await getAvailability(date));
    } finally {
      setAvailabilityLoading(false);
    }
  }, [date]);

  useEffect(() => {
    void refreshAvailability();
    const interval = window.setInterval(() => void refreshAvailability(), 15000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void refreshAvailability();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refreshAvailability]);

  const choosePackage = (id: string, roomId?: string) => {
    setSelectedId(id);
    const nextRoom = roomId ?? roomsForPackage(id)[0]?.id ?? "";
    setSelectedRoom(nextRoom);
    setBookingError("");
  };

  const openBooking = (id?: string) => {
    if (id) choosePackage(id);
    setBookingOpen(true);
    setSubmitted(false);
    setBookingError("");
    setMobileOpen(false);
  };

  const submitBooking = async (event: FormEvent) => {
    event.preventDefault();
    setBookingPending(true);
    setBookingError("");
    const result = await createBooking({
      customerName: name,
      phone,
      packageId: selectedId,
      room: selectedRoom,
      date,
      time,
      duration,
    });
    setBookingPending(false);
    if (!result.success) {
      setBookingError(result.message);
      await refreshAvailability();
      return;
    }
    setBookingCode(result.code);
    setSubmitted(true);
    await refreshAvailability();
  };

  const minutesFromDayStart = (value: string) => {
    const parts = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    })
      .format(new Date(value))
      .split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
  };

  const selectRoomFromSchedule = (roomId: string, packageId: string) => {
    choosePackage(packageId, roomId);
    setActiveTier((roomOptions.find((room) => room.id === roomId)?.tier ?? "Reguler") as TierName);
    setBookingOpen(true);
    setSubmitted(false);
  };

  return (
    <div className="site-shell">
      <VisualEffects />
      <header className="nav">
        <a className="brand" href="#home" aria-label="Dragon Station">
          <span className="brand-mark">
            <Image
              src="/dragon-station-logo.svg"
              alt=""
              width={46}
              height={46}
              priority
              unoptimized
            />
          </span>
          <span>
            <strong>DRAGON</strong>
            <small>STATION</small>
          </span>
        </a>
        <nav className={mobileOpen ? "nav-links is-open" : "nav-links"} aria-label="Navigasi utama">
          <a href="#home" onClick={() => setMobileOpen(false)}>
            Home
          </a>
          <a href="#rooms" onClick={() => setMobileOpen(false)}>
            Rooms
          </a>
          <a href="#facilities" onClick={() => setMobileOpen(false)}>
            Facilities
          </a>
          <a href="#availability" onClick={() => setMobileOpen(false)}>
            Availability
          </a>
          <a href="#pricing" onClick={() => setMobileOpen(false)}>
            Pricing
          </a>
          <button className="button button-primary nav-mobile-cta" onClick={() => openBooking()}>
            Booking
          </button>
        </nav>
        <div className="nav-actions">
          <span className="open-badge">
            <i /> Open 24 Hours
          </span>
          <button className="button button-primary nav-cta gap-y-[9px]! gap-x-[20px]!" onClick={() => openBooking()}>
            <Icon name="calendar" size={17} /> Booking
          </button>
          <button
            className="menu-button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Buka menu"
          >
            <Icon name={mobileOpen ? "x" : "menu"} />
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-photo" />
          <div className="hero-grid" />
          <div className="hero-floor" aria-hidden="true" />
          <div className="orb orb-one" />
          <div className="orb orb-two" />
          <div className="hero-content">
            <div className="eyebrow">
              <span>
                <Icon name="zap" size={15} />
              </span>{" "}
              DRAGON STATION / NEXT LEVEL EXPERIENCE
            </div>
            <h1>
              YOUR GAME.
              <br />
              <span className="h1-purple">YOUR RULES.</span>
              <br />
              <span className="h1-cyan">YOUR ARENA.</span>
            </h1>
            <p>
              Bukan sekadar bermain. Rasakan pengalaman gaming tanpa batas bersama Dragon
              Station.
            </p>
            <div className="hero-actions">
              <button className="button button-primary button-large" onClick={() => openBooking()}>
                BOOK YOUR ROOM <Icon name="arrow" size={19} />
              </button>
              <a className="button button-ghost button-large" href="#rooms">
                EXPLORE ARENA
              </a>
            </div>
            <div className="hero-proof">
              <div className="avatar-stack">
                <span>DS</span>
                <span>P3</span>
                <span>P4</span>
                <span>P5</span>
              </div>
              <div>
                <strong>Tempat mabar andalan</strong>
                <small>Beroperasi nonstop sejak 1 Januari 2025</small>
              </div>
            </div>
          </div>
          <div className="hero-console" aria-hidden="true">
            <div className="console-glow" />
            <div className="controller">
              <div className="controller-light" />
              <div className="controller-body">
                <span className="stick stick-left" />
                <span className="stick stick-right" />
                <span className="dpad">+</span>
                <span className="buttons">
                  ••
                  <br />
                  ••
                </span>
                <span className="touchpad" />
              </div>
            </div>
            <div className="floating-card floating-one">
              <Icon name="gamepad" />
              <span>
                <small>Total konsol</small>
                <strong>13 Unit</strong>
              </span>
            </div>
            <div className="floating-card floating-two">
              <Icon name="clock" />
              <span>
                <small>Jam operasional</small>
                <strong>24 / 7</strong>
              </span>
            </div>
          </div>
          <div className="hero-stats">
            <div>
              <CountUp target={13} />
              <span>ACTIVE CONSOLES</span>
            </div>
            <div>
              <CountUp target={4} pad={2} />
              <span>ROOM CLASSES</span>
            </div>
            <div>
              <CountUp target={3} pad={2} />
              <span>PLAYSTATION GENERATIONS</span>
            </div>
            <div>
              <CountUp target={24} suffix="/7" />
              <span>GAMING ACCESS</span>
            </div>
          </div>
        </section>

        <section className="marquee" aria-label="Layanan tersedia">
          <div className="marquee-track">
            <div className="marquee-group">
              <span><PlayStationLogo /> PLAYSTATION 3</span>
              <i /> <span><PlayStationLogo /> PLAYSTATION 4</span>
              <i /> <span><PlayStationLogo /> PLAYSTATION 5</span>
              <i /> <span><NetflixLogo /> NETFLIX</span>
              <i /> <span><MicLogo /> KARAOKE</span>
              <i /> <span><SnackLogo /> SNACK & DRINKS</span>
              <i />
            </div>
            <div className="marquee-group" aria-hidden="true">
              <span><PlayStationLogo /> PLAYSTATION 3</span>
              <i /> <span><PlayStationLogo /> PLAYSTATION 4</span>
              <i /> <span><PlayStationLogo /> PLAYSTATION 5</span>
              <i /> <span><NetflixLogo /> NETFLIX</span>
              <i /> <span><MicLogo /> KARAOKE</span>
              <i /> <span><SnackLogo /> SNACK & DRINKS</span>
              <i />
            </div>
          </div>
        </section>

        <section className="section rooms-section" id="rooms">
          <div className="section-heading split-heading">
            <div>
              <span className="section-kicker">Choose Your Arena</span>
              <h2>
                Choose Your
                <br />
                <em>Arena.</em>
              </h2>
            </div>
            <p>
              Dari sesi santai yang hemat sampai Suite serba lengkap, setiap bilik dirancang agar
              kamu betah lebih lama.
            </p>
          </div>
          <div className="tier-grid">
            {tierDescriptions.map((tier, index) => (
              <article className={`tier-card flex min-w-0 flex-col ${tier.color}`} key={tier.name}>
                <div className="tier-visual" aria-hidden="true" />
                <div className="tier-index">0{index + 1}</div>
                <div className="tier-icon">
                  <Icon
                    name={
                      index === 0
                        ? "gamepad"
                        : index === 1
                          ? "users"
                          : index === 2
                            ? "sparkles"
                            : "zap"
                    }
                    size={26}
                  />
                </div>
                <h3>{tier.name}</h3>
                <ul aria-label={`Fasilitas ${tier.name}`} className="mt-3 flex flex-1 flex-col gap-2 text-sm text-(--muted)">
                  {tier.facilities.map((facility) => (
                    <li className="flex items-start gap-2" key={facility}>
                      <span className="mt-0.5 shrink-0 text-(--cyan)"><Icon name="check" size={16} /></span>
                      {facility}
                    </li>
                  ))}
                </ul>
                <div className="tier-meta flex-wrap gap-x-2">
                  <span className="text-sm!">
                    {packages.filter((item) => item.tier === tier.name).map((item) => `${item.units} ${item.console.replace("PlayStation ", "PS")}`).join(" · ")}
                  </span>
                  <strong className="tier-price">
                    {tier.name !== "Suite" && "PS mulai "}
                    {Math.min(...packages.filter((item) => item.tier === tier.name).map((item) => item.price)) / 1000}K
                    <small className="ml-0.5 text-sm! text-(--muted)!">/jam</small>
                  </strong>
                </div>
                <button
                  type="button"
                  className="tier-book button button-primary"
                  onClick={() => {
                    const firstPackage = packages.find((item) => item.tier === tier.name);
                    openBooking(firstPackage?.id);
                  }}
                >
                  BOOK {tier.name.toUpperCase()} <Icon name="arrow" size={17} />
                </button>
              </article>
            ))}
          </div>
          <div className="entertainment-strip flex-wrap">
            <div className="entertainment-copy">
              <span className="mini-icon shrink-0"><Icon name="tv" /></span>
              <div>
                <small className="text-sm!">Paket hiburan Deluxe</small>
                <strong>Nonton atau karaoke? Bisa dua-duanya.</strong>
              </div>
            </div>
            <div className="entertainment-price flex-wrap">
              <span className="text-sm!">
                Netflix <strong>{deluxeEntertainment[0][1]}/jam</strong>
              </span>
              <span className="text-sm!">
                Netflix + karaoke <strong>{deluxeEntertainment[4][1]}/jam</strong>
              </span>
              <a className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-bold text-(--cyan)! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--cyan)" href="#deluxe-rates">
                Lihat semua paket <Icon name="arrow" size={16} />
              </a>
            </div>
          </div>
        </section>

        <section className="section facilities-section" id="facilities">
          <div className="facility-panel">
            <div className="facility-photo">
              <div className="photo-label">
                <span>
                  <Icon name="sparkles" size={17} />
                </span>{" "}
                Comfort first
              </div>
              <div className="photo-credit">Foto: Branden Skeli / Unsplash</div>
            </div>
            <div className="facility-content">
              <span className="section-kicker">Gaming Experience</span>
              <h2>
                The Gaming <em>Experience.</em>
              </h2>
              <p>
                Main fokus, istirahat nyaman. Kami menyiapkan ruang bersih dan fasilitas lengkap
                untuk sesi singkat maupun maraton.
              </p>
              <div className="facility-list">
                {[
                  ["snow", "Pilihan ruangan ber-AC", "Suite ber-AC; area Reguler menggunakan kipas angin"],
                  ["sofa", "Sofa nyaman", "Duduk santai tanpa cepat lelah"],
                  ["store", "Snack & minuman", "Tersedia teman mabar, nobar atau hanya sekedar ingin ngemil santai\u00a0\u00a0"],
                  ["sparkles", "Rutin dibersihkan", "Ruang bersih, wangi dan perangkat terawat"],
                  ["tv", "Netflix ready", "Nonton film favorit dengan fasilitas terbaik"],
                  ["music", "Karaoke", "Seru-seruan bernyanyi\u00a0\u00a0tanpa canggung"],
                ].map(([icon, title, text]) => (
                  <div className="facility-item" key={title}>
                    <span>
                      <Icon name={icon as IconName} />
                    </span>
                    <div>
                      <strong>{title}</strong>
                      <small>{text}</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="section availability-section" id="availability">
          <div className="section-heading split-heading availability-heading">
            <div>
              <span className="section-kicker">Find Your Gaming Time</span>
              <h2>
                Find Your
                <br />
                <em>Gaming Time.</em>
              </h2>
            </div>
            <div className="live-copy">
              <span className="live-badge">
                <i /> Live
              </span>
              <p>
                Jadwal diperbarui otomatis setiap 15 detik. Blok berwarna menandakan bilik sudah
                terisi.
              </p>
            </div>
          </div>

          <div className="date-strip" aria-label="Pilih tanggal ketersediaan">
            {dateChoices.map((choice) => {
              const parsed = new Date(`${choice}T12:00:00`);
              return (
                <button
                  type="button"
                  className={date === choice ? "selected" : ""}
                  onClick={() => setDate(choice)}
                  key={choice}
                >
                  <span>
                    {parsed.toLocaleDateString("id-ID", { weekday: "short" }).replace(".", "")}
                  </span>
                  <strong>{parsed.getDate()}</strong>
                  <small>{parsed.toLocaleDateString("id-ID", { month: "short" })}</small>
                </button>
              );
            })}
          </div>

          <div className="tier-tabs" role="tablist" aria-label="Kelas ruangan">
            {(["Reguler", "Extra", "Deluxe", "Suite"] as TierName[]).map((tier) => (
              <button
                type="button"
                role="tab"
                aria-selected={activeTier === tier}
                className={activeTier === tier ? "selected" : ""}
                onClick={() => setActiveTier(tier)}
                key={tier}
              >
                {tier}
              </button>
            ))}
          </div>

          <div className="schedule-shell" aria-busy={availabilityLoading}>
            <div className="schedule-scroll">
              <div className="schedule-axis">
                <span className="schedule-corner">Bilik</span>
                <div>
                  {Array.from({ length: 9 }, (_, index) => index * 3).map((hour) => (
                    <span style={{ left: `${(hour / 24) * 100}%` }} key={hour}>
                      {String(hour).padStart(2, "0")}:00
                    </span>
                  ))}
                </div>
              </div>
              {visibleRooms.map((room) => {
                const roomBookings = availability.filter((booking) => booking.room === room.id);
                return (
                  <div className="schedule-row" key={room.id}>
                    <button
                      className="schedule-room"
                      type="button"
                      onClick={() => selectRoomFromSchedule(room.id, room.packageId)}
                    >
                      <strong>{room.label}</strong>
                      <span>{roomBookings.length ? `${roomBookings.length} jadwal terisi` : "Kosong seharian"}</span>
                    </button>
                    <div className="schedule-track">
                      {roomBookings.map((booking) => {
                        const startMinute = minutesFromDayStart(booking.startAt);
                        const endMinute = minutesFromDayStart(booking.endAt);
                        const durationMinute =
                          endMinute > startMinute ? endMinute - startMinute : 1440 - startMinute;
                        return (
                          <button
                            type="button"
                            className={`schedule-block ${booking.status}`}
                            style={{
                              left: `${(startMinute / 1440) * 100}%`,
                              width: `${Math.max((durationMinute / 1440) * 100, 3.5)}%`,
                            }}
                            onClick={() => selectRoomFromSchedule(room.id, room.packageId)}
                            title={`Terisi ${formatTime(booking.startAt)}–${formatTime(booking.endAt)}`}
                            key={booking.id}
                          >
                            <strong>Terisi</strong>
                            <span>
                              {formatTime(booking.startAt)}–{formatTime(booking.endAt)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {availabilityLoading && (
                <div className="schedule-loading">Memperbarui jadwal terbaru…</div>
              )}
            </div>
          </div>
          <div className="availability-legend">
            <span>
              <i className="available" /> Tersedia
            </span>
            <span>
              <i className="occupied" /> Terisi / terkonfirmasi
            </span>
            <button type="button" onClick={() => openBooking()}>
              Pilih jadwal <Icon name="arrow" size={17} />
            </button>
          </div>
        </section>

        <section className="section pricing-section" id="pricing">
          <div className="section-heading centered">
            <span className="section-kicker">Pricing &amp; Packages</span>
            <h2>
              Pricing &amp; <em>Packages.</em>
            </h2>
            <p>Pilih konsol dan kelas favoritmu. Semua harga dihitung per jam.</p>
          </div>
          <div className="price-table-wrap">
            <div className="price-table-head">
              <span>Pilihan unit</span>
              <span>Jumlah unit</span>
              <span>Harga / jam</span>
              <span />
            </div>
            {packages.map((item) => (
              <div className={`price-row ${item.tier === "Suite" ? "featured" : ""}`} key={item.id}>
                <div className="price-name">
                  <span>
                    <Icon name={item.icon} />
                  </span>
                  <div>
                    <strong>
                      {item.tier} · {item.console}
                    </strong>
                    <small>{item.note}</small>
                  </div>
                </div>
                <div className="unit-pill">{item.units} unit</div>
                <div className="price-value">
                  <small>Rp</small>
                  {item.price.toLocaleString("id-ID")}
                </div>
                <button onClick={() => openBooking(item.id)}>
                  Pilih <Icon name="chevron" size={16} />
                </button>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-5 max-w-[1050px] scroll-mt-24 rounded-2xl border border-(--line) bg-(--panel) p-5 sm:p-6" id="deluxe-rates">
            <h3 className="text-lg font-bold">Netflix, karaoke &amp; bundling Deluxe</h3>
            <p className="mt-1! text-sm text-(--muted)">Tarif per jam. Harga PS saja tercantum di daftar konsol di atas.</p>
            <dl className="mt-4 grid gap-x-6 md:grid-cols-2">
              {deluxeEntertainment.map(([service, rate]) => (
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-(--line) py-2.5 text-sm" key={service}>
                  <dt>{service}</dt>
                  <dd className="font-bold text-(--mint)">{rate}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4! text-sm text-(--muted)"><strong className="text-white">Rekomendasi:</strong> Deluxe PS + Netflix dengan tarif yang sama seperti PS saja. Belum ada promo aktif yang diumumkan.</p>
            <p className="mt-4! text-sm text-(--muted)">Reservasi online tersedia untuk PlayStation. Untuk Netflix, karaoke, atau bundling, tanyakan ketersediaan kepada petugas di lokasi.</p>
          </div>
        </section>
        <section className="section scroll-mt-20" id="contact" aria-labelledby="contact-title">
          <div className="section-heading">
            <span className="text-sm font-bold tracking-widest text-(--cyan) uppercase">Kunjungi kami</span>
            <h2 id="contact-title">Lokasi <em>&amp; Kontak</em></h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="flex flex-col items-start gap-6 rounded-2xl border border-(--line) bg-(--panel) p-6 sm:p-8">
              <dl className="grid gap-5 text-sm">
                <div>
                  <dt className="flex items-center gap-2 font-bold"><Icon name="pin" size={18} /> Alamat</dt>
                  <dd className="mt-1 text-(--muted)">{stationAddress}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-2 font-bold"><Icon name="clock" size={18} /> Jam operasional</dt>
                  <dd className="mt-1 text-(--muted)">Buka 24 jam setiap hari</dd>
                </div>
                <div>
                  <dt className="font-bold">WhatsApp CS</dt>
                  <dd className="mt-1 text-(--muted)">Nomor resmi belum tersedia.</dd>
                </div>
              </dl>
              <a
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-(--cyan) px-4 text-sm font-bold text-[#07110f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--cyan)"
                href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
              >
                Buka di Google Maps <Icon name="arrow" size={17} />
              </a>
            </div>
            <iframe
              title="Peta lokasi Dragon Station di Payaman, Nganjuk"
              src={`https://maps.google.com/maps?q=${mapQuery}&output=embed`}
              loading="lazy"
              className="min-h-80 w-full rounded-2xl border border-(--line) bg-(--panel) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--cyan)"
            />
          </div>
        </section>

        <section className="section cta-section">
          <div className="cta-card">
            <div className="cta-grid" />
            <div>
              <span className="section-kicker">Final Call</span>
              <h2>
                Ready Player One?
                <br />
                <em>Book Your Arena!</em>
              </h2>
              <p>
                Pilih waktu, tentukan ruangan, dan amankan sesi bermainmu dalam beberapa langkah.
              </p>
            </div>
            <button className="button button-light button-large" onClick={() => openBooking()}>
              Book Your Arena <Icon name="arrow" />
            </button>
          </div>
        </section>
      </main>

      <footer>
        <div className="footer-main">
          <div className="footer-brand">
            <a className="brand" href="#home">
              <span className="brand-mark">
                <Image
                  src="/dragon-station-logo.svg"
                  alt=""
                  width={46}
                  height={46}
                  unoptimized
                />
              </span>
              <span>
                <strong>DRAGON</strong>
                <small>STATION</small>
              </span>
            </a>
            <p>Markas mabar 24 jam dengan pilihan konsol dan ruang untuk setiap gaya main.</p>
          </div>
          <div>
            <h4>Jelajahi</h4>
            <a href="#rooms">Pilihan ruang</a>
            <a href="#facilities">Fasilitas</a>
            <a href="#availability">Ketersediaan live</a>
            <a href="#pricing">Daftar harga</a>
            <a href="#contact" className="inline-flex min-h-11 items-center text-sm! text-(--muted)! focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--cyan)">Lokasi &amp; Kontak</a>
          </div>
          <div>
            <h4>Informasi</h4>
            <span>Buka 24 jam nonstop</span>
            <span>13 unit konsol</span>
            <span>Reservasi online</span>
          </div>
          <div className="footer-book">
            <h4>Waktunya mabar</h4>
            <p>Jangan biarkan slot favoritmu diambil pemain lain.</p>
            <button onClick={() => openBooking()}>
              Booking slot <Icon name="arrow" size={17} />
            </button>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2025 Dragon Station. All rights reserved.</span>
          <span>Play. Chill. Repeat.</span>
        </div>
      </footer>

      {bookingOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(e) => e.target === e.currentTarget && setBookingOpen(false)}
        >
          <div
            className="booking-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-title"
          >
            <button
              className="modal-close"
              onClick={() => setBookingOpen(false)}
              aria-label="Tutup formulir"
            >
              <Icon name="x" />
            </button>
            {!submitted ? (
              <>
                <div className="modal-heading">
                  <span className="modal-icon">
                    <Icon name="calendar" />
                  </span>
                  <div>
                    <span>Reservasi online</span>
                    <h2 id="booking-title">Amankan slot mainmu.</h2>
                    <p>Isi detail berikut. Pembayaran dilakukan langsung di lokasi.</p>
                  </div>
                </div>
                <form onSubmit={submitBooking}>
                  <div className="form-section">
                    <label className="form-label">01 · Pilih unit</label>
                    <div className="package-select-grid">
                      {packages.map((item) => (
                        <button
                          type="button"
                          className={selectedId === item.id ? "selected" : ""}
                          onClick={() => choosePackage(item.id)}
                          key={item.id}
                        >
                          <span>{item.tier}</span>
                          <strong>{item.console.replace("PlayStation ", "PS")}</strong>
                          <small>Rp{item.price.toLocaleString("id-ID")}/jam</small>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="form-section">
                    <div className="duration-heading">
                      <span className="form-label">02 · Pilih bilik</span>
                      <small>{packageRooms.length} bilik untuk paket ini</small>
                    </div>
                    <div className="room-select-grid">
                      {packageRooms.map((room) => {
                        const occupied = availability.some((booking) => booking.room === room.id);
                        return (
                          <button
                            type="button"
                            className={selectedRoom === room.id ? "selected" : ""}
                            onClick={() => {
                              setSelectedRoom(room.id);
                              setBookingError("");
                            }}
                            key={room.id}
                          >
                            <span>{room.label}</span>
                            <small className={occupied ? "has-booking" : ""}>
                              {occupied ? "Lihat jam tersedia" : "Kosong seharian"}
                            </small>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="form-section form-grid">
                    <label>
                      <span className="form-label">03 · Tanggal</span>
                      <div className="input-wrap">
                        <Icon name="calendar" size={18} />
                        <input
                          type="date"
                          min={today}
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          required
                        />
                      </div>
                    </label>
                    <label>
                      <span className="form-label">04 · Jam mulai</span>
                      <div className="input-wrap">
                        <Icon name="clock" size={18} />
                        <input
                          type="time"
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          required
                        />
                      </div>
                    </label>
                  </div>
                  <div className="form-section duration-row">
                    <div className="duration-heading">
                      <span className="form-label">05 · Durasi bermain</span>
                      <small>Geser untuk melihat pilihan</small>
                    </div>
                    <div className="duration-picker">
                      {Array.from({ length: 12 }, (_, index) => index + 1).map((hour) => (
                        <button
                          type="button"
                          className={duration === hour ? "selected" : ""}
                          onClick={() => setDuration(hour)}
                          key={hour}
                        >
                          {hour} jam
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="form-section form-grid">
                    <label>
                      <span className="form-label">06 · Nama pemesan</span>
                      <input
                        className="text-input"
                        placeholder="Nama lengkap"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </label>
                    <label>
                      <span className="form-label">07 · Nomor WhatsApp</span>
                      <input
                        className="text-input"
                        type="tel"
                        placeholder="08xx xxxx xxxx"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                      />
                    </label>
                  </div>
                  <div className="booking-summary">
                    <div>
                      <span>Estimasi total</span>
                      <small>
                        {selected.tier} · {selected.console} ·{" "}
                        {`${duration} jam`}
                      </small>
                    </div>
                    <strong>
                      <>
                        <small>Rp</small>
                        {total.toLocaleString("id-ID")}
                      </>
                    </strong>
                  </div>
                  {bookingError && (
                    <p className="booking-error" role="alert">
                      {bookingError}
                    </p>
                  )}
                  <button
                    className="button button-primary submit-button"
                    type="submit"
                    disabled={bookingPending}
                  >
                    {bookingPending ? "Memeriksa slot…" : "Kirim reservasi"}{" "}
                    {!bookingPending && <Icon name="arrow" />}
                  </button>
                  <p className="form-note">
                    <Icon name="check" size={15} /> Slot langsung terkunci dan terkonfirmasi
                    begitu reservasi terkirim. Tanpa DP, bayar di tempat.
                  </p>
                </form>
              </>
            ) : (
              <div className="success-state">
                <span className="success-icon">
                  <Icon name="check" size={38} />
                </span>
                <span className="section-kicker">Reservasi terkonfirmasi</span>
                <h2>Slot kamu sudah terkunci.</h2>
                <p>
                  Reservasi atas nomor <strong>{phone}</strong> sudah terkonfirmasi. Tunjukkan
                  kode reservasi ini saat tiba, pembayaran dilakukan di tempat.
                </p>
                <div className="success-ticket">
                  <div>
                    <span>Kode reservasi</span>
                    <strong>{bookingCode}</strong>
                  </div>
                  <div>
                    <span>Pemesan</span>
                    <strong>{name}</strong>
                  </div>
                  <div>
                    <span>Unit</span>
                    <strong>
                      {selected.tier} · {selected.console}
                    </strong>
                  </div>
                  <div>
                    <span>Bilik</span>
                    <strong>{roomOptions.find((room) => room.id === selectedRoom)?.label}</strong>
                  </div>
                  <div>
                    <span>Jadwal</span>
                    <strong>
                      {new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })}{" "}
                      · {time} · {`${duration} jam`}
                    </strong>
                  </div>
                  <div>
                    <span>Estimasi</span>
                    <strong>
                      {`Rp${total.toLocaleString("id-ID")}`}
                    </strong>
                  </div>
                </div>
                <button
                  className="button button-primary submit-button"
                  onClick={() => setBookingOpen(false)}
                >
                  Selesai
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
