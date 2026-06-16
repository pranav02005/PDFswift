import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PDFSwift — Free PDF Editor",
  description:
    "Edit, merge, split, and manage PDFs entirely in your browser. No signup. No watermarks. No limits.",
  keywords: ["PDF editor", "free PDF", "merge PDF", "split PDF", "edit PDF online"],
  openGraph: {
    title: "PDFSwift — Free PDF Editor",
    description: "Professional PDF editing in your browser. Always free.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0A0B0F] text-slate-200 antialiased">
        {children}
      </body>
    </html>
  );
}
