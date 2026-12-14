import type { Metadata } from "next";
import { Open_Sans, Raleway } from "next/font/google";
import "./globals.css";

const raleway = Raleway({
  variable: "--font-raleway",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "UNR Yearly Session | Working Groups Registration",
  description:
    "Working group registration and real-time capacity management for the Nordic Youth Council (UNR) Yearly Session.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${raleway.variable} ${openSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f7f9fb] text-[#454547] font-sans selection:bg-[#006eb6]/15 selection:text-[#004f85]">
        {children}
      </body>
    </html>
  );
}
