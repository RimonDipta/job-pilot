import type { ReactNode } from "react";
export function Container({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      {children}
    </main>
  );
}
