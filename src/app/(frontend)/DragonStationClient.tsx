"use client";

import React, { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  createBooking,
  createFoodOrder,
  getAvailability,
  getFoodOrderStatus,
  getMenuItems,
  type MenuItem,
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
  | "zap"
  | "wifi"
  | "utensils"
  | "wallet"
  | "car"
  | "moon"
  | "bath"
  | "instagram";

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
    wifi: (<><path d="M5 12.55a11 11 0 0 1 14.08 0" /><path d="M1.42 9a16 16 0 0 1 21.16 0" /><path d="M8.53 16.11a6 6 0 0 1 6.95 0" /><circle cx="12" cy="20" r="1" fill="currentColor" /></>),
    utensils: (<><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" /><path d="M7 2v20" /><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" /></>),
    wallet: (<><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" /><path d="M3 5v14a2 2 0 0 0 2 2h16v-5" /><path d="M18 12a2 2 0 0 0 0 4h4v-4Z" /></>),
    car: (<><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H8.2c-.8 0-1.5.4-1.9 1.1L4.6 11l-2.1.3C1.6 11.4 1 12.1 1 13v3c0 .6.4 1 1 1h2" /><circle cx="7" cy="17" r="2" /><path d="M9 17h6" /><circle cx="17" cy="17" r="2" /></>),
    moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
    instagram: (<><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></>),
    bath: (<><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.683 3 4 3.683 4 4.5V17" /><path d="M2 12h20" /><path d="M4 12v2a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4v-2" /><path d="m6 18-1 2M18 18l1 2" /></>),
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
    const selector = [
      "main .hero-content > *",
      "main .hero-reel",
      "main .hero-stats > *",
      "main .marquee",
      "main .section-heading .section-kicker",
      "main .section-heading h2",
      "main .section-heading p",
      "main .tier-card",
      "main .facility-photo",
      "main .facility-content > .section-kicker",
      "main .facility-content > h2",
      "main .facility-content > p",
      "main .facility-item",
      "main .date-strip",
      "main .tier-tabs",
      "main .schedule-shell",
      "main .availability-legend",
      "main .contact-eyebrow",
      "main .contact-big-title",
      "main .contact-ref-item",
      "main .contact-follow",
      "main .contact-socials",
      "main .contact-map",
      "main .cta-card",
    ].join(", ");
    const targets = Array.from(document.querySelectorAll<HTMLElement>(selector));
    const groups = new Map<Element, number>();
    targets.forEach((el) => {
      const parent = el.parentElement ?? document.body;
      const index = groups.get(parent) ?? 0;
      groups.set(parent, index + 1);
      el.dataset.reveal = "";
      el.style.setProperty("--reveal-delay", `${Math.min(index, 6) * 100}ms`);
    });
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("revealed");
          entry.target.closest("section")?.classList.add("revealed");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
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
    note: "Semua ruang Deluxe bisa PS3, PS4 & Netflix. Karaoke hanya di Ruang Deluxe 1.",
    icon: "sparkles" as IconName,
  },
  {
    id: "deluxe-ps4",
    tier: "Deluxe",
    console: "PlayStation 4",
    price: 14000,
    units: 2,
    note: "Semua ruang Deluxe bisa PS3, PS4 & Netflix. Karaoke hanya di Ruang Deluxe 1.",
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
    image: "/room-reguler.svg",
    tagline: "Simple gaming experience",
    facilities: ["Area bermain terbuka", "Kipas angin", "Sofa nyaman"],
    color: "mint",
  },
  {
    name: "Extra",
    image: "/room-extra.svg",
    tagline: "Enhanced comfort",
    facilities: ["Ruang bermain bersama (2 TV dalam 1 ruangan)", "AC sejuk", "Sofa nyaman"],
    color: "cyan",
  },
  {
    name: "Deluxe",
    image: "/room-deluxe.svg",
    tagline: "Netflix & karaoke experience",
    facilities: ["Ruang privat yang bersih & nyaman", "AC sejuk", "Sofa empuk", "PS3, PS4 & Netflix di semua ruang", "Karaoke hanya di Ruang 1"],
    color: "purple",
  },
  {
    name: "Suite",
    image: "/room-suite.svg",
    tagline: "Ultimate PS5 lounge",
    facilities: ["Ruang privat lebih luas, bersih dan nyaman", "Layar TV lebih besar", "AC sejuk", "Sofa empuk", "Cocok untuk rame-rame"],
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
const maxBookingDate = toDateInput(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  });

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  useEffect(() => {
    const saved = window.localStorage.getItem("ds-theme");
    if (saved === "light" || saved === "dark") setTheme(saved);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("ds-theme", theme);
  }, [theme]);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingInfoOpen, setBookingInfoOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("deluxe-ps4");
  const [duration, setDuration] = useState<number | null>(null);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("19:00");
  const [bookingDate, setBookingDate] = useState(today);
  const [bookingTime, setBookingTime] = useState("");
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [bookingCode, setBookingCode] = useState("");
  const [bookingStatus, setBookingStatus] = useState("");
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orderOpen, setOrderOpen] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orderRoom, setOrderRoom] = useState<string>(roomOptions[0].id);
  const [orderName, setOrderName] = useState("");
  const [orderPhone, setOrderPhone] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"qris" | "cash">("qris");
  const [orderPending, setOrderPending] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderCode, setOrderCode] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const cartTotal = menuItems.reduce((sum, item) => sum + item.price * (cart[item.id] ?? 0), 0);
  const cartCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const [selectedRoom, setSelectedRoom] = useState("deluxe-ps4-1");
  const [service, setService] = useState("PlayStation");
  const [activeTier, setActiveTier] = useState<TierName>("Deluxe");
  const [openPriceTier, setOpenPriceTier] = useState<string>("Deluxe");
  const [mapOpen, setMapOpen] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [availability, setAvailability] = useState<PublicBooking[]>([]);
  const [bookingAvailability, setBookingAvailability] = useState<PublicBooking[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [bookingPending, setBookingPending] = useState(false);
  const [bookingError, setBookingError] = useState("");

  const selected = useMemo(
    () => packages.find((item) => item.id === selectedId) ?? packages[0],
    [selectedId],
  );
  const tierPackages = packages.filter((item) => item.tier === selected.tier);
  const serviceOptions: { name: string; label: string; price: number; packageId?: string }[] =
    selected.tier === "Deluxe"
      ? [
          ...tierPackages.map((item) => ({ name: "PlayStation", label: item.console.replace("PlayStation ", "PS"), price: item.price, packageId: item.id })),
          { name: "Netflix", label: "Netflix", price: 10000 },
          ...(selectedRoom === "deluxe-ps3-1"
            ? [
                { name: "Karaoke", label: "Karaoke", price: 15000 },
                { name: "Netflix + Karaoke", label: "Netflix + Karaoke", price: 15000 },
              ]
            : []),
          ...tierPackages.map((item) => ({ name: "PlayStation + Netflix", label: `${item.console.replace("PlayStation ", "PS")} + Netflix`, price: item.price, packageId: item.id })),
          ...(selectedRoom === "deluxe-ps3-1"
            ? [{ name: "PlayStation + Netflix + Karaoke", label: "PS + Netflix + Karaoke", price: 15000 }]
            : []),
        ]
      : selected.tier === "Suite"
        ? [{ name: "PlayStation + Netflix + Karaoke", label: "PS5 + Netflix + Karaoke", price: 20000 }]
        : tierPackages.map((item) => ({ name: "PlayStation", label: item.console.replace("PlayStation ", "PS"), price: item.price, packageId: item.id }));
  const activeService =
    serviceOptions.find((item) => item.name === service && (!item.packageId || item.packageId === selectedId)) ??
    serviceOptions[0];
  const total = activeService.price * (duration ?? 0);
  const packageRooms = useMemo(
    () => roomOptions.filter((room) => room.tier === selected.tier),
    [selected.tier],
  );
  const karaokeSelected = selected.tier === "Deluxe" && activeService.name.includes("Karaoke");
  const selectedStart = bookingDate && bookingTime ? new Date(`${bookingDate}T${bookingTime}:00+07:00`).getTime() : Number.NaN;
  const selectedEnd = selectedStart + (duration ?? 1) * 60 * 60 * 1000;
  const roomOccupiedAtSelection = (roomId: string) =>
    bookingAvailability.some(
      (booking) =>
        booking.room === roomId &&
        new Date(booking.startAt).getTime() < selectedEnd &&
        new Date(booking.endAt).getTime() > selectedStart,
    );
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

  useEffect(() => {
    void getMenuItems().then(setMenuItems);
  }, []);

  useEffect(() => {
    if (!orderCode) return;
    const load = async () => {
      const status = await getFoodOrderStatus(orderCode);
      if (status) setOrderStatus(status);
    };
    void load();
    const interval = window.setInterval(() => void load(), 10000);
    return () => window.clearInterval(interval);
  }, [orderCode]);

  const submitFoodOrder = async (event: FormEvent) => {
    event.preventDefault();
    setOrderError("");
    setOrderPending(true);
    const result = await createFoodOrder({
      room: orderRoom,
      customerName: orderName,
      phone: orderPhone,
      items: Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => ({ id, qty })),
      note: orderNote,
      paymentMethod,
    });
    setOrderPending(false);
    if (!result.success) {
      setOrderError(result.message);
      return;
    }
    setOrderCode(result.code);
    setOrderStatus(result.status);
  };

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
  useEffect(() => {
    if (!bookingDate) {
      setBookingAvailability([]);
      return;
    }
    let cancelled = false;
    const load = async () => {
      const rows = await getAvailability(bookingDate);
      if (!cancelled) setBookingAvailability(rows);
    };
    void load();
    const interval = window.setInterval(() => void load(), 15000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [bookingDate]);

  const choosePackage = (id: string, roomId?: string) => {
    setSelectedId(id);
    setService("PlayStation");
    const nextRoom = roomId ?? roomsForPackage(id)[0]?.id ?? "";
    setSelectedRoom(nextRoom);
    setBookingError("");
  };

  const chooseTier = (tier: string) => {
    const sameConsole = packages.find((item) => item.tier === tier && item.console === selected.console);
    const first = packages.find((item) => item.tier === tier);
    if (sameConsole ?? first) choosePackage((sameConsole ?? first)!.id);
  };

  const chooseConsole = (consoleName: string) => {
    const next = packages.find((item) => item.tier === selected.tier && item.console === consoleName);
    if (!next || next.id === selectedId) return;
    setSelectedId(next.id);
    if (selected.tier !== "Deluxe") {
      setService("PlayStation");
      setSelectedRoom(roomsForPackage(next.id)[0]?.id ?? "");
    }
    setBookingError("");
  };

  const openBooking = (id?: string) => {
    if (id) choosePackage(id);
    setBookingInfoOpen(true);
    setSubmitted(false);
    setBookingError("");
    setMobileOpen(false);
  };

  const submitBooking = async (event: FormEvent) => {
    event.preventDefault();
    if (!bookingDate) {
      setBookingError("Pilih tanggal bermain dulu ya.");
      return;
    }
    if (!bookingTime) {
      setBookingError("Pilih jam mulai dulu ya.");
      return;
    }
    if (!duration) {
      setBookingError("Pilih durasi bermain dulu ya.");
      return;
    }
    if (roomOccupiedAtSelection(selectedRoom)) {
      setBookingError("Bilik itu sudah terisi di jam tersebut. Pilih bilik lain yang masih kosong ya.");
      return;
    }
    setBookingPending(true);
    setBookingError("");
    const result = await createBooking({
      customerName: name,
      phone,
      packageId: selectedId,
      room: selectedRoom,
      date: bookingDate,
      time: bookingTime,
      duration,
      service: activeService.name,
    });
    setBookingPending(false);
    if (!result.success) {
      setBookingError(result.message);
      await refreshAvailability();
      return;
    }
    setBookingCode(result.code);
    setBookingStatus(result.status);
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
    setBookingInfoOpen(true);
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
            Beranda
          </a>
          <a href="#rooms" onClick={() => setMobileOpen(false)}>
            Ruangan
          </a>
          <a href="#facilities" onClick={() => setMobileOpen(false)}>
            Fasilitas
          </a>
          <a href="#availability" onClick={() => setMobileOpen(false)}>
            Ketersediaan
          </a>
          <a href="#pricing" onClick={() => setMobileOpen(false)}>
            Harga
          </a>
          <a href="#menu" onClick={() => setMobileOpen(false)}>
            Menu
          </a>
          <a href="#contact" onClick={() => setMobileOpen(false)}>
            Kontak
          </a>
          <button className="button button-primary nav-mobile-cta" onClick={() => openBooking()}>
            Booking
          </button>
        </nav>
        <div className="nav-actions">
          <button className="button button-primary nav-cta gap-y-[9px]! gap-x-[20px]!" onClick={() => openBooking()}>
            <Icon name="calendar" size={17} /> Booking
          </button>
          <button
            type="button"
            className="theme-toggle"
            aria-label={theme === "dark" ? "Mode terang" : "Mode gelap"}
            title={theme === "dark" ? "Mode terang" : "Mode gelap"}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>
            ) : (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
            )}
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
                <Icon name="clock" size={15} />
              </span>{" "}
              BUKA 24 JAM | SETIAP HARI
            </div>
            <h1>
              YOUR GAME.
              <br />
              <span className="h1-purple">YOUR RULES.</span>
              <br />
              <span className="h1-cyan">YOUR ARENA.</span>
            </h1>
            <p>
              Main PlayStation, nonton Netflix, dan Karaoke — semua hiburan favoritmu ada di Dragon Station.
            </p>
            <div className="hero-actions">
              <button className="button button-primary button-large" onClick={() => openBooking()}>
                BOOKING <Icon name="arrow" size={19} />
              </button>
              <a className="button button-ghost button-large" href="#rooms">
                JELAJAHI ARENA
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
          <a
            className="hero-reel"
            href="https://www.instagram.com/reel/DE1-mR2zyp-/"
            target="_blank"
            rel="noreferrer"
            aria-label="Tonton video promosi Dragon Station di Instagram"
          >
            <span className="hero-reel-play">
              <Icon name="play" size={26} />
            </span>
            <span className="hero-reel-label">Video Promosi</span>
          </a>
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
              <span className="section-kicker">Choose Your Room</span>
              <h2>
                Pilih Ruang
                <br />
                <em>Mainmu.</em>
              </h2>
            </div>
          </div>
          <div className="tier-grid">
            {tierDescriptions.map((tier, index) => (
              <article className={`tier-card flex min-w-0 flex-col ${tier.color}`} key={tier.name}>
                <div className="tier-photo">
                  <Image src={tier.image} alt={`Suasana ${tier.name} Room`} width={720} height={480} unoptimized />
                </div>
                <h3>{tier.name.toUpperCase()} ROOM</h3>
                <span className="available-badge">Available</span>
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
                    {packages.filter((item) => item.tier === tier.name).map((item) => `${item.units > 1 ? `${item.units} ` : ""}${item.console.replace("PlayStation ", "PS")}`).join(" · ")}
                  </span>
                  <strong className="tier-price">
                    {"Start "}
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
            </div>
            <div className="facility-content">
              <span className="section-kicker">Gaming Facilities</span>
              <h2 className="facility-title-small">
                Fasilitas <em>Main Maksimal.</em>
              </h2>
              <div className="facility-list">
                {[
                  ["gamepad", "Pilihan Game Beragam", "Berbagai game untuk menemani keseruanmu."],
                  ["wifi", "Wi-Fi Gratis", "Tetap terhubung selama bermain."],
                  ["utensils", "Snack & Minuman", "Beragam pilihan tersedia langsung di kasir."],
                  ["car", "Area Parkir", "Fasilitas parkir untuk pelanggan."],
                  ["moon", "Mushola", "Tempat beribadah bagi pelanggan."],
                  ["bath", "Kamar Mandi", "Fasilitas umum untuk kenyamananmu."],
                ].map(([icon, title, text], index) => (
                  <div
                    className={`facility-item${index === 0 ? " facility-featured" : ""}`}
                    key={title}
                  >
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
              <span className="section-kicker">Available Slots</span>
              <h2>
                Lihat Slot yang
                <br />
                <em>Tersedia.</em>
              </h2>
            </div>
            <div className="live-copy">
              <span className="live-badge">
                <i /> Live
              </span>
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
                  {Array.from({ length: 25 }, (_, index) => index).map((hour) => (
                    <span style={{ left: `${(hour / 24) * 100}%` }} key={hour}>
                      {String(hour).padStart(2, "0")}.00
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
                      <strong>{room.label.replace("Ruang ", "")}</strong>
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
                              width: `${Math.min(Math.max((durationMinute / 1440) * 100, 3.5), 100 - (startMinute / 1440) * 100)}%`,
                            }}
                            onClick={() => selectRoomFromSchedule(room.id, room.packageId)}
                            title={`${booking.status === "menunggu_verifikasi" ? "Pending" : "Terisi"} ${formatTime(booking.startAt)}–${formatTime(booking.endAt)}`}
                            key={booking.id}
                          >
                            <strong>{booking.status === "menunggu_verifikasi" ? "Pending" : "Terisi"}</strong>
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
              <i className="pending" /> Pending
            </span>
            <span>
              <i className="occupied" /> Terisi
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
              Harga &amp; <em>Paket.</em>
            </h2>
          </div>
          <div className="price-accordion">
            {tierDescriptions.map((tier) => {
              const open = openPriceTier === tier.name;
              const cheapest = Math.min(
                ...packages.filter((item) => item.tier === tier.name).map((item) => item.price),
              );
              return (
                <div className={`price-acc-item ${open ? "is-open" : ""}`} key={tier.name}>
                  <button
                    type="button"
                    className="price-acc-head"
                    aria-expanded={open}
                    onClick={() => setOpenPriceTier(open ? "" : tier.name)}
                  >
                    <span className="price-acc-name">{tier.name}</span>
                    <span className="price-acc-from">
                      mulai Rp{cheapest.toLocaleString("id-ID")}/jam
                    </span>
                    <span className="price-acc-chevron">
                      <Icon name="chevron" size={18} />
                    </span>
                  </button>
                  {open && (
                    <div className="price-acc-body">
                      {packages
                        .filter((item) => item.tier === tier.name)
                        .map((item) => (
                          <button key={item.id} onClick={() => openBooking(item.id)}>
                            <span>{item.tier === "Suite" ? "PS5, Netflix, Karaoke" : item.console.replace("PlayStation ", "PS")}</span>
                            <strong>Rp{item.price.toLocaleString("id-ID")}/jam</strong>
                            <small>{item.tier === "Deluxe" ? "4 ruang · ketuk untuk booking" : `${item.units} unit · ketuk untuk booking`}</small>
                          </button>
                        ))}
                      {tier.name === "Deluxe" &&
                        [
                          ["Netflix", "10K"],
                          ["Karaoke", "15K"],
                          ["Netflix + Karaoke", "15K"],
                          ["PS + Netflix + Karaoke", "15K"],
                        ].map(([service, rate]) => (
                          <div className="price-chip" key={service}>
                            <span>{service}</span>
                            <strong>{rate}/jam</strong>
                          </div>
                        ))}
                      {tier.name === "Deluxe" && (
                        <p className="price-note">Semua ruang Deluxe bisa PS3, PS4 &amp; Netflix. Karaoke hanya tersedia di Deluxe 1.</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        <section className="section menu-section" id="menu">
          <div className="section-heading centered">
            <span className="section-kicker">Food &amp; Drinks</span>
            <h2>
              Pesan Makanan &amp; <em>Minuman.</em>
            </h2>
          </div>
          {menuItems.length === 0 ? (
            <p className="menu-empty">Menu sedang disiapkan, silakan langsung ke kasir untuk pembelian.</p>
          ) : (
            <div className="menu-grid">
              {menuItems.map((item) => (
                <article className="menu-card" key={item.id}>
                  <span className="menu-category">{item.category}</span>
                  <strong>{item.name}</strong>
                  <span className="menu-price">Rp{item.price.toLocaleString("id-ID")}</span>
                  {item.isAvailable ? (
                    <div className="menu-qty">
                      <button type="button" aria-label={`Kurangi ${item.name}`} onClick={() => setCart((c) => ({ ...c, [item.id]: Math.max(0, (c[item.id] ?? 0) - 1) }))}>−</button>
                      <span>{cart[item.id] ?? 0}</span>
                      <button type="button" aria-label={`Tambah ${item.name}`} onClick={() => setCart((c) => ({ ...c, [item.id]: Math.min(20, (c[item.id] ?? 0) + 1) }))}>+</button>
                    </div>
                  ) : (
                    <span className="menu-soldout">Habis</span>
                  )}
                </article>
              ))}
            </div>
          )}
          <div className="menu-cta">
            <button className="button button-primary button-large" disabled={cartCount === 0} onClick={() => { setOrderOpen(true); setOrderError(""); }}>
              Pesan Sekarang{cartCount > 0 ? ` · ${cartCount} item · Rp${cartTotal.toLocaleString("id-ID")}` : ""}
            </button>
          </div>
        </section>

        <section className="section scroll-mt-20 contact-compact" id="contact" aria-labelledby="contact-title">
          <div className="contact-ref">
            <div className="contact-ref-left">
              <p className="contact-eyebrow">— Keep Close</p>
              <h2 id="contact-title" className="contact-big-title">Lokasi &amp; <em>Kontak.</em></h2>
              <div className="contact-ref-grid">
                <a className="contact-ref-item" href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noreferrer">
                  <Icon name="pin" size={20} />
                  <span>{stationAddress}</span>
                </a>
                <a className="contact-ref-item" href="https://wa.me/6282231119965?text=Halo%20Dragon%20Station%2C%20saya%20ingin%20bertanya%20tentang%20reservasi." target="_blank" rel="noreferrer">
                  <Icon name="users" size={20} />
                  <span>WhatsApp Admin</span>
                </a>
                <a className="contact-ref-item" href="https://www.instagram.com/dragon_station66" target="_blank" rel="noreferrer">
                  <Icon name="instagram" size={20} />
                  <span>@dragon_station66</span>
                </a>
                <div className="contact-ref-item">
                  <Icon name="clock" size={20} />
                  <span>Open 24 Hours<br />Setiap hari, tanpa libur</span>
                </div>
              </div>
              <p className="contact-follow">Follow Us</p>
              <div className="contact-socials">
                <a href="https://www.instagram.com/dragon_station66" target="_blank" rel="noreferrer" aria-label="Instagram Dragon Station @dragon_station66">
                  <Icon name="instagram" size={18} />
                </a>
                <a href="https://wa.me/6282231119965?text=Halo%20Dragon%20Station%2C%20saya%20ingin%20bertanya%20tentang%20reservasi." target="_blank" rel="noreferrer" aria-label="WhatsApp Admin Dragon Station">
                  <Icon name="users" size={18} />
                </a>
                <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noreferrer" aria-label="Lokasi Dragon Station di Google Maps">
                  <Icon name="pin" size={18} />
                </a>
              </div>
            </div>
            <div className="contact-map">
              <iframe
                title="Peta lokasi Dragon Station"
                src={`https://maps.google.com/maps?q=${mapQuery}&z=16&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </section>

        <section className="section cta-section">
          <div className="cta-card">
            <div className="cta-grid" />
            <div>
              <h2>
                Siap Bermain?
                <br />
                <em>Pesan Arenamu!</em>
              </h2>
            </div>
            <div className="cta-side">
              <button className="button button-primary button-large" onClick={() => openBooking()}>
                Pesan Arenamu <Icon name="arrow" />
              </button>
            </div>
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

      {bookingInfoOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setBookingInfoOpen(false)}>
          <div className="booking-modal booking-info-modal" role="dialog" aria-modal="true" aria-labelledby="booking-info-title">
            <button className="modal-close" onClick={() => setBookingInfoOpen(false)} aria-label="Tutup informasi booking">
              <Icon name="x" />
            </button>
            <h2 id="booking-info-title"><span className="booking-info-icon">i</span> INFORMASI BOOKING</h2>
            <ul className="booking-info-list">
              <li>✓ Pastikan <strong>tanggal dan unit</strong> telah sesuai.</li>
              <li>✓ Masukkan <strong>nomor WhatsApp aktif</strong>. Admin akan mengirim chat verifikasi via WA.</li>
              <li>✓ Pesanan berstatus <strong>Menunggu Verifikasi</strong> hingga chat WhatsApp dari admin kamu terima.</li>
              <li><strong>Pembayaran:</strong> Bayar di tempat (Pay on Arrival), tanpa DP.</li>
            </ul>
            <button className="button button-primary submit-button" onClick={() => { setBookingInfoOpen(false); setBookingOpen(true); setSubmitted(false); setBookingError(""); setMobileOpen(false); }}>
              SAYA MENGERTI
            </button>
          </div>
        </div>
      )}

      {orderOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setOrderOpen(false)}>
          <div className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="order-title">
            <button className="modal-close" onClick={() => setOrderOpen(false)} aria-label="Tutup pesanan">
              <Icon name="x" />
            </button>
            {!orderCode ? (
              <>
                <div className="modal-heading">
                  <span className="modal-icon"><Icon name="utensils" /></span>
                  <div>
                    <span>Order makanan &amp; minuman</span>
                    <h2 id="order-title">Diantar ke bilikmu.</h2>
                    <p>Bayar lewat QRIS sekarang, atau cash saat pesanan diterima.</p>
                  </div>
                </div>
                <form onSubmit={submitFoodOrder}>
                  <div className="form-section compact-booking">
                    <div className="order-summary">
                      {menuItems.filter((item) => (cart[item.id] ?? 0) > 0).map((item) => (
                        <p key={item.id}><span>{item.name} × {cart[item.id]}</span><strong>Rp{(item.price * cart[item.id]).toLocaleString("id-ID")}</strong></p>
                      ))}
                      <p className="order-total"><span>Total</span><strong>Rp{cartTotal.toLocaleString("id-ID")}</strong></p>
                    </div>
                    <label>
                      <span className="form-label">Bilikmu</span>
                      <select className="compact-select tier-select" value={orderRoom} onChange={(e) => setOrderRoom(e.target.value)} aria-label="Bilik">
                        {roomOptions.map((room) => (
                          <option value={room.id} key={room.id}>{room.label}</option>
                        ))}
                      </select>
                    </label>
                    <div className="form-grid">
                      <label>
                        <span className="form-label">Nama pemesan</span>
                        <input className="text-input" placeholder="Nama lengkap" value={orderName} onChange={(e) => setOrderName(e.target.value)} required />
                      </label>
                      <label>
                        <span className="form-label">Nomor WhatsApp</span>
                        <input className="text-input" placeholder="08xx xxxx xxxx" value={orderPhone} onChange={(e) => setOrderPhone(e.target.value)} required />
                      </label>
                    </div>
                    <label>
                      <span className="form-label">Catatan (boleh kosong)</span>
                      <input className="text-input" placeholder="Mis. tidak pedas, es sedikit" value={orderNote} onChange={(e) => setOrderNote(e.target.value)} />
                    </label>
                  </div>
                  <div className="form-section compact-booking">
                    <span className="form-label">Pembayaran</span>
                    <div className="service-chips">
                      <button type="button" className={paymentMethod === "qris" ? "selected" : ""} onClick={() => setPaymentMethod("qris")}>QRIS <small>bayar sekarang</small></button>
                      <button type="button" className={paymentMethod === "cash" ? "selected" : ""} onClick={() => setPaymentMethod("cash")}>Cash <small>saat pesanan diterima</small></button>
                    </div>
                    {paymentMethod === "qris" ? (
                      <div className="qris-box">
                        <strong>Scan QRIS Dragon Station</strong>
                        <span>Gambar QRIS resmi menyusul dari pemilik. Setelah membayar sebesar Rp{cartTotal.toLocaleString("id-ID")}, tekan Konfirmasi pesanan — admin akan memeriksa pembayaranmu.</span>
                      </div>
                    ) : (
                      <p className="compact-note">Siapkan uang tunai Rp{cartTotal.toLocaleString("id-ID")}, dibayar saat pesananmu diterima di bilik.</p>
                    )}
                  </div>
                  {orderError && <p className="booking-error" role="alert">{orderError}</p>}
                  <button className="button button-primary submit-button" type="submit" disabled={orderPending || cartCount === 0}>
                    {orderPending ? "Mengirim pesanan…" : "Konfirmasi pesanan"} {!orderPending && <Icon name="arrow" />}
                  </button>
                </form>
              </>
            ) : (
              <div className="success-state success-simple">
                <span className="success-icon"><Icon name="check" size={30} /></span>
                <h2>Pesanan diterima</h2>
                <p className="success-code">{orderCode}</p>
                <p className="success-summary">
                  {roomOptions.find((room) => room.id === orderRoom)?.label} · <strong>Rp{cartTotal.toLocaleString("id-ID")}</strong>
                  <br />
                  Status: <strong>{{ menunggu: "Menunggu", disiapkan: "Disiapkan", diantar: "Diantar ke bilik", selesai: "Selesai", dibatalkan: "Dibatalkan" }[orderStatus] ?? orderStatus}</strong>
                </p>
                <p className="success-note">{paymentMethod === "qris" ? "Pembayaran QRIS-mu menunggu konfirmasi admin. Pesananmu kami antar ke bilik." : "Pesananmu kami antar ke bilik. Siapkan uang tunai, dibayar saat pesanan diterima."}</p>
                <button className="button button-primary submit-button" onClick={() => { setOrderOpen(false); setOrderCode(""); setCart({}); }}>
                  Selesai
                </button>
              </div>
            )}
          </div>
        </div>
      )}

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
                  <div className="form-section compact-booking">
                    <div>
                      <label>
                        <span className="form-label">01 · Kelas ruangan</span>
                        <select className="compact-select tier-select" value={selected.tier} onChange={(e) => chooseTier(e.target.value)} aria-label="Kelas ruangan">
                          {["Reguler", "Extra", "Deluxe", "Suite"].map((tier) => (
                            <option value={tier} key={tier}>
                              {tier}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div>
                      <span className="form-label">02 · Bilik</span>
                      <div className="service-chips">
                        {packageRooms.map((room) => {
                          const occupied = roomOccupiedAtSelection(room.id);
                          const noKaraoke = false;
                          return (
                            <button type="button" key={room.id} disabled={occupied || noKaraoke} className={selectedRoom === room.id && !occupied ? "selected" : ""} onClick={() => { setSelectedRoom(room.id); if (room.id !== "deluxe-ps3-1" && service.includes("Karaoke")) setService("PlayStation"); setBookingError(""); }}>
                              {room.label} <small>{noKaraoke ? "tanpa karaoke" : occupied ? "terisi di jam ini" : "kosong"}</small>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <span className="form-label">03 · Paket layanan</span>
                      <div className="service-chips">
                        {serviceOptions.map((item) => (
                          <button
                            type="button"
                            key={item.label}
                            className={activeService.label === item.label ? "selected" : ""}
                            onClick={() => {
                              setService(item.name);
                              if (item.packageId && item.packageId !== selectedId) {
                                setSelectedId(item.packageId);
                                if (selected.tier !== "Deluxe") setSelectedRoom(roomsForPackage(item.packageId)[0]?.id ?? "");
                              }
                              if (selected.tier === "Deluxe" && !item.packageId) setSelectedId("deluxe-ps3");
                              if (selected.tier === "Deluxe" && item.name.includes("Karaoke")) setSelectedRoom("deluxe-ps3-1");
                              setBookingError("");
                            }}
                          >
                            {item.label} <small>Rp{item.price.toLocaleString("id-ID")}/jam</small>
                          </button>
                        ))}
                      </div>
                      {selected.tier === "Deluxe" && <small className="compact-note">Semua ruang Deluxe bisa PS3, PS4 &amp; Netflix. Karaoke hanya tersedia di Deluxe 1.</small>}
                      {selected.tier !== "Deluxe" && selected.tier !== "Suite" && <small className="compact-note">Netflix tersedia di Deluxe dan Suite. Karaoke hanya di Deluxe 1 dan Suite.</small>}
                    </div>
                    <div className="compact-schedule">
                      <label>
                        <span className="form-label">04 · Tanggal</span>
                        <input className="text-input" type="date" min={today} max={maxBookingDate} value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} required />
                      </label>
                      <label>
                        <span className="form-label">Jam mulai</span>
<div className="time-picker">
                          <button type="button" className={`compact-select time-picker-button${bookingTime ? "" : " is-placeholder"}`} onClick={() => setTimePickerOpen((open) => !open)} aria-label="Jam mulai">
                            {bookingTime ? bookingTime.replace(":", ".") : "Pilih jam"}
                          </button>
                          {timePickerOpen && (
                            <div className="time-picker-panel">
                              <div className="time-picker-column" aria-label="Jam">
                                {Array.from({ length: 24 }, (_, hour) => {
                                  const value = String(hour).padStart(2, "0");
                                  const active = bookingTime.startsWith(`${value}:`);
                                  return (
                                    <button type="button" key={value} className={active ? "active" : ""} onClick={() => { setBookingTime(`${value}:${bookingTime.slice(3) || "00"}`); if (bookingTime.slice(3)) setTimePickerOpen(false); }}>
                                      {value}
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="time-picker-column" aria-label="Menit">
                                {["00", "15", "30", "45"].map((minute) => {
                                  const active = bookingTime.endsWith(`:${minute}`);
                                  return (
                                    <button type="button" key={minute} className={active ? "active" : ""} onClick={() => { setBookingTime(`${bookingTime.slice(0, 2) || "19"}:${minute}`); setTimePickerOpen(false); }}>
                                      {minute}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </label>
                      <label>
                        <span className="form-label">Durasi</span>
                        <select className={`compact-select${duration ? "" : " is-placeholder"}`} value={duration ?? ""} onChange={(e) => setDuration(Number(e.target.value))} aria-label="Durasi bermain" required>
                          <option value="" disabled>Pilih durasi</option>
                          {Array.from({ length: 12 }, (_, index) => index + 1).map((hour) => (
                            <option value={hour} key={hour}>{hour} jam</option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                  <div className="form-section form-grid">
                    <label>
                      <span className="form-label">05 · Nama pemesan</span>
                      <input
                        className="text-input"
                        placeholder="Nama lengkap"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </label>
                    <label>
                      <span className="form-label">06 · Nomor WhatsApp</span>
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
                        {selected.tier} · {activeService.name} ·{" "}
                        {duration ? `${duration} jam` : "durasi belum dipilih"}
                      </small>
                    </div>
                    <strong>
                      <>
                        {duration ? (
                          <>
                            <small>Rp</small>
                            {total.toLocaleString("id-ID")}
                          </>
                        ) : (
                          "—"
                        )}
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
                    <Icon name="check" size={15} /> Setelah terkirim, reservasi berstatus
                    Menunggu Verifikasi. Admin akan mengirim chat WhatsApp ke nomor yang kamu
                    cantumkan; reservasi menjadi Terkonfirmasi setelah chat tersebut kamu terima.
                    Tanpa DP, bayar di tempat.
                  </p>
                </form>
              </>
            ) : (
              <div className="success-state success-simple">
                <span className="success-icon">
                  <Icon name="check" size={30} />
                </span>
                <h2>{bookingStatus === "menunggu_verifikasi" ? "Menunggu Verifikasi" : "Reservasi terkonfirmasi"}</h2>
                <p className="success-code">{bookingCode}</p>
                <p className="success-summary">
                  {name} · {roomOptions.find((room) => room.id === selectedRoom)?.label} · {activeService.name.replaceAll("PlayStation", "PS")}
                  <br />
                  {new Date(`${bookingDate}T00:00:00`).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })} · {bookingTime} WIB · {duration} jam · <strong>Rp{total.toLocaleString("id-ID")}</strong>
                </p>
                <p className="success-note">
                  {bookingStatus === "menunggu_verifikasi"
                    ? "Admin akan mengirim chat WhatsApp ke nomor yang kamu cantumkan. Reservasi menjadi Terkonfirmasi setelah chat tersebut kamu terima. Tunjukkan kode ini saat tiba. Bayar di tempat, tanpa DP."
                    : "Tunjukkan kode ini saat tiba. Bayar di tempat, tanpa DP."}
                </p>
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
