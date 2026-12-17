'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
    { href: "/", label: "Home" },
    { href: "/stats", label: "Stats" },
    { href: "/matches", label: "Matches" },
    { href: "/teams", label: "Teams" },
    { href: "/summary", label: "Season" },
];

export default function AppNav() {
    const pathname = usePathname();

    const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

    return (
        // Phones: two rows (title, then tabs), so the header scrolls away instead of
        // sticking and eating screen height. From sm up it is one sticky row.
        <header className="sm:sticky top-0 z-20 bg-pitch-deep text-white shadow-md pt-[env(safe-area-inset-top)]">
            <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center gap-x-4 px-4">
                <Link href="/admin" className="font-display italic font-extrabold text-2xl pt-2 sm:py-2 whitespace-nowrap">
                    Umelka<span className="text-bib"> League</span>
                </Link>
                <nav aria-label="Main" className="flex-1">
                    {/* Phones: five equal tabs across the full width, no scrolling */}
                    <ul className="grid grid-cols-5 -mx-4 sm:mx-0 sm:flex sm:justify-end sm:gap-1">
                        {TABS.map(({ href, label }) => (
                            <li key={href}>
                                <Link
                                    href={href}
                                    aria-current={isActive(href) ? "page" : undefined}
                                    className={`block text-center px-1 sm:px-3 py-2.5 sm:py-3.5 text-sm font-semibold border-b-4 whitespace-nowrap transition-colors ${
                                        isActive(href)
                                            ? "border-bib text-white"
                                            : "border-transparent text-white/70 hover:text-white"
                                    }`}
                                >
                                    {label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>
        </header>
    );
}
