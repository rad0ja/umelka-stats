'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    CalendarDaysIcon,
    HomeIcon,
    ScaleIcon,
    TableCellsIcon,
    TrophyIcon,
} from "@heroicons/react/24/outline";

const TABS = [
    { href: "/", label: "Home", Icon: HomeIcon },
    { href: "/stats", label: "Tables", Icon: TableCellsIcon },
    { href: "/matches", label: "Matches", Icon: CalendarDaysIcon },
    { href: "/teams", label: "Teams", Icon: ScaleIcon },
    { href: "/summary", label: "Season", Icon: TrophyIcon },
];

export default function AppNav() {
    const pathname = usePathname();

    const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

    return (
        <>
            <header className="sticky top-0 z-20 bg-pitch-deep text-white shadow-md pt-[env(safe-area-inset-top)]">
                <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center gap-x-4 px-4">
                    <Link href="/" className="font-display italic font-extrabold text-2xl py-2 whitespace-nowrap">
                        Umelka<span className="text-bib"> League</span>
                    </Link>
                    <nav aria-label="Main" className="hidden sm:block flex-1 overflow-x-auto">
                        <ul className="flex sm:justify-end gap-1 -mx-3 sm:mx-0">
                            {TABS.map(({ href, label }) => (
                                <li key={href}>
                                    <Link
                                        href={href}
                                        aria-current={isActive(href) ? "page" : undefined}
                                        className={`block px-3 py-3.5 text-sm font-semibold border-b-4 whitespace-nowrap transition-colors ${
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

            {/* Phones: the tabs live in a bottom bar within thumb reach. z-10 so dialogs (also z-10, portalled later) cover it. */}
            <nav
                aria-label="Main"
                className="sm:hidden fixed inset-x-0 bottom-0 z-10 bg-pitch-deep text-white shadow-[0_-2px_8px_rgba(0,0,0,0.25)] pb-[env(safe-area-inset-bottom)]"
            >
                <ul className="grid grid-cols-5">
                    {TABS.map(({ href, label, Icon }) => (
                        <li key={href}>
                            <Link
                                href={href}
                                aria-current={isActive(href) ? "page" : undefined}
                                className={`flex h-16 flex-col items-center justify-center gap-0.5 border-t-4 text-xs font-semibold transition-colors ${
                                    isActive(href)
                                        ? "border-bib text-white"
                                        : "border-transparent text-white/70"
                                }`}
                            >
                                <Icon aria-hidden="true" className="size-6" />
                                {label}
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </>
    );
}
