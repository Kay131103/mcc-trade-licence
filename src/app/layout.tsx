import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ವ್ಯಾಪಾರ ಪರವಾನಗಿ · Mangaluru City Corporation",
  description:
    "Trade licence workflow for MCC field officers — Kannada/English, SAKALA timelines, AI assistance.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="kn">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Kannada:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
