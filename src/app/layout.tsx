import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "PulseSupport AI | Customer Support", template: "%s | PulseSupport AI" },
  description: "AI customer support and ticket triage for platforms in Zambia.",
  icons: { icon: "/pulse.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZM">
      <body>{children}</body>
    </html>
  );
}
