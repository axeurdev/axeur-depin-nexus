import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "AXEUR // DePIN Nexus — Global Node Telemetry",
  description:
    "Institutional-grade telemetry for the AXEUR decentralized physical infrastructure network: live 3D hub topology, node metrics, delegation yields, and mesh CLI.",
  applicationName: "AXEUR // DePIN Nexus",
};

export const viewport: Viewport = {
  themeColor: "#05070a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="bg-[#05070a]">
      <body className="min-h-screen bg-[#05070a] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
