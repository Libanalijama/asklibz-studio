import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AskLibz — AI Creator Studio",
  description:
    "AskLibz personal multi-agent studio for YouTube, Instagram, and TikTok.",
  icons: {
    icon: "/asklibz-icon.png",
    apple: "/asklibz-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased min-h-screen bg-[#040b11] text-[#e6f4f9]">
        {children}
      </body>
    </html>
  );
}
