"use client";

import { useEffect } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Lamp from "@/components/ui/lamp";

const greetings = [
    "Welcome back! We’ve missed you.",
    "It’s great to have you back with us!",
    "Glad to see you again!",
    "Welcome back, buddy!",
] as const;

export default function AuthPage() {
    const { data: session, status } = useSession();
    const router = useRouter();

    useEffect(() => {
        if (session) {
            router.push("/feed");
        }
    }, [session, router]);

    if (status === "loading") {
        return (
            <main className="flex min-h-svh items-center justify-center bg-slate-950 text-slate-50">
                <p className="text-lg font-medium">Loading...</p>
            </main>
        );
    }

    if (session) return null;

    return (
        <main className="flex min-h-svh flex-col bg-slate-950">
            <Lamp words={greetings}>
                <button
                    type="button"
                    onClick={() => signIn()}
                    className="mt-8 rounded-xl bg-cyan-300 px-6 py-2 font-semibold text-slate-950 transition-colors hover:bg-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
                >
                    Sign In
                </button>
            </Lamp>
        </main>
    );
}
