import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Console — Anwar Mydheen K.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-ink selection:bg-primary selection:text-on-primary-container">
      {children}
    </div>
  );
}
