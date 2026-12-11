import Lamp from "@/components/ui/lamp";

const headlineWords = ["smarter", "better", "faster"] as const;

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col bg-slate-950">
      <Lamp before="Read news the" words={headlineWords} after="way." />
      <footer className="px-5 pb-6 pt-3 text-center text-sm text-slate-300">
        Developed with ❤️ by{" "}
        <a
          href="https://ruthvikghagarwaleportfolio.netlify.app/"
          className="block text-cyan-300 hover:underline focus-visible:underline sm:inline"
          target="_blank"
          rel="noopener noreferrer"
        >
          Ruthvik Ghagarwale
        </a>
      </footer>
    </main>
  );
}
