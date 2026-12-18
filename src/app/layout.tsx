import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { authConfigured } from "@/auth";
import { AuthButton, RatingsNote } from "@/components/AuthButton";
import { Providers } from "@/components/Providers";
import { WatchlistCount } from "@/components/WatchlistButton";
import { usingSampleData } from "@/lib/data";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "What2Watch",
  description: "Rate what you've watched. Get movie picks that match your taste.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const authEnabled = authConfigured();
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-950 text-zinc-100">
        <Providers authEnabled={authEnabled}>
          <header className="sticky top-0 z-10 border-b border-zinc-900 bg-zinc-950/85 backdrop-blur">
            {/* On phones the links drop to a second row under the logo and sign-in, so nothing overflows. */}
            <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
              <Link href="/" className="text-lg font-bold tracking-tight">
                What<span className="text-amber-400">2</span>Watch
              </Link>
              <div className="order-last flex w-full gap-5 text-sm text-zinc-400 sm:order-none sm:w-auto sm:gap-4">
                <Link href="/search" className="hover:text-zinc-100">Search</Link>
                <Link href="/watchlist" className="hover:text-zinc-100">
                  Watchlist
                  <WatchlistCount />
                </Link>
                <Link href="/ratings" className="hover:text-zinc-100">My ratings</Link>
              </div>
              {authEnabled && (
                <div className="ml-auto">
                  <AuthButton />
                </div>
              )}
            </nav>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
          <footer className="border-t border-zinc-900 px-4 py-6 text-center text-xs text-zinc-500">
            {usingSampleData() ? (
              <p>Showing built-in sample movies: set TMDB_READ_TOKEN for real data.</p>
            ) : (
              <p>
                Movie data and images from{" "}
                <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer" className="text-zinc-300 hover:text-amber-300">
                  TMDB
                </a>
                . This product uses the TMDB API but is not endorsed or certified by TMDB.
              </p>
            )}
            {authEnabled ? <RatingsNote /> : <p className="mt-1">Your ratings and watchlist are saved in this browser.</p>}
          </footer>
        </Providers>
      </body>
    </html>
  );
}
