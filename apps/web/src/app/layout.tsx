import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./foundation.css";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const plusJakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-plus-jakarta-sans" });

export const metadata: Metadata = {
  title: "StackPlus HRIS",
  description: "Platform pengelolaan sumber daya manusia StackPlus Studio.",
  icons: { icon: "/logo-icon.png", apple: "/logo-icon.png" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={inter.variable + " " + plusJakarta.variable + " font-sans"}>
        {children}
        <Toaster position="top-right" reverseOrder={false} toastOptions={{ className: "hris-toast", style: { background: "var(--brand-surface)", color: "var(--brand-ink-dark)", border: "1px solid var(--brand-line)", fontFamily: "inherit" }, success: { iconTheme: { primary: "var(--success)", secondary: "var(--success-soft)" } }, error: { iconTheme: { primary: "var(--danger)", secondary: "var(--danger-soft)" } } }} />
      </body>
    </html>
  );
}
