import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin — GServ AI",
  description: "GServ AI admin dashboard — enquiries only. Sign-in required.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
