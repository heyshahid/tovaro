import { Theme } from "@/components/Site";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { COPY } from "@/lib/copy";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  openGraph: {
    title: "Tovaro",
    description: "A shared workspace for content, conversations and growth.",
    images: ["/tovaro-icon.png"],
  },
  twitter: { card: "summary", title: "Tovaro", images: ["/tovaro-icon.png"] },
  title: {
    default: COPY.appName,
    template: `%s | ${COPY.appName}`,
  },
  description: "One calm workspace for your socials, inbox, and growth.",
  icons: {
    icon: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased bg-[var(--bg)] text-[var(--text)]">
        <Theme />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "Tovaro",
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web, Windows",
            }),
          }}
        />
        {children}
      </body>
    </html>
  );
}
