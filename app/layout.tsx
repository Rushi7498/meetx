import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MeetX — Meetings made simple",
  description: "Browser-based meetings and webinars by MeetX.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
