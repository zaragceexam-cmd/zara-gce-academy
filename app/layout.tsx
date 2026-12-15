import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Zara GCE Academy",
  description: "Find expert tutors and prepare for Cameroon GCE examinations."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
