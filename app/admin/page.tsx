import { getAdminSession, isAdminConfigured } from "../../lib/admin-auth";
import { getFullCmsData } from "../../lib/content-store";
import AdminDashboard from "./components/admin-dashboard";
import AdminLogin from "./components/admin-login";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    return <AdminLogin configured={isAdminConfigured()} />;
  }
  const data = await getFullCmsData();
  return <AdminDashboard initialData={data} username={session.u} />;
}
