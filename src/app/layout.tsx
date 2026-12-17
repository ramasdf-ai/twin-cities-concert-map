import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Twin Cities Shows",
  description: "Who's playing where in Minneapolis & St. Paul today, tomorrow and this weekend.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
