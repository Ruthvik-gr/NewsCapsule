"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

const navItemClass =
  "whitespace-nowrap rounded-full px-3 py-2 text-sm text-slate-100 hover:bg-cyan-300/10 hover:text-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300";

export function Navbar() {
  const { data: session } = useSession();

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-3 top-[max(1rem,env(safe-area-inset-top))] z-50 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap justify-center gap-1 rounded-full border border-cyan-400/20 bg-slate-900/95 p-1.5 shadow-lg"
    >
      <Link className={navItemClass} href="/">Home</Link>
      {session ? (
        <>
          <Link className={navItemClass} href="/feed">Feed</Link>
          <button className={navItemClass} type="button" onClick={() => signOut({ callbackUrl: "/" })}>
            Sign out
          </button>
        </>
      ) : (
        <Link className={navItemClass} href="/auth">Login</Link>
      )}
    </nav>
  );
}
