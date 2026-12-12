import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Booking Engine", template: "%s · Booking Engine" },
  description: "Online booking and scheduling.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
