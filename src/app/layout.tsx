import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nuansa Bening | Manajemen Kas & Layanan Cleaning Toilet",
  description:
    "Aplikasi pembukuan kas masuk, kas keluar, profit bersih, pelanggan, dan jadwal perawatan Nuansa Bening.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
