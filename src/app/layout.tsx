import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./conectida-theme.css";

export const metadata: Metadata = {
  title: {
    default: "Conectida — One world. Different fields.",
    template: "%s | Conectida",
  },
  description:
    "A global network bringing people, interests, communities, and ideas together across every field.",
  applicationName: "Conectida",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Conectida",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101114",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
