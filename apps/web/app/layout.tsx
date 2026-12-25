import "./globals.css";
import type { ReactNode } from "react";
import { appConfig } from "@jobpilot/config";
export const metadata = {
  title: appConfig.name,
  description: appConfig.description,
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
