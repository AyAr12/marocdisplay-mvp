import { ThemeToggle } from "@/components/theme-toggle";

/**
 * Page d'accueil temporaire du chantier 0.
 * Sert uniquement à valider que :
 *  - Next.js tourne
 *  - Tailwind compile
 *  - shadcn/ui rend correctement (Button)
 *  - next-themes bascule light / dark / system
 *
 * Remplacée par le vrai dashboard (login + redirect) au chantier 3.
 */
export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background text-foreground">
      <div className="flex flex-col items-center gap-2">
        <h1 className="text-4xl font-bold tracking-tight">MarocDisplay</h1>
        <p className="text-muted-foreground">MVP — Digital Signage Cloud</p>
      </div>

      <div className="flex items-center gap-4">
        <ThemeToggle />
        <span className="rounded-full border px-3 py-1 text-xs text-muted-foreground">
          Chantier 0 — Bootstrap
        </span>
      </div>
    </div>
  );
}