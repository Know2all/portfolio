import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { readPortfolioContentWithMeta } from "@/lib/portfolio-store";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const initialData = await readPortfolioContentWithMeta();

  return (
    <AdminDashboard
      initialContent={initialData.content}
      initialSource={initialData.source}
      sessionExpiresAt={new Date(session.exp * 1000).toISOString()}
    />
  );
}
