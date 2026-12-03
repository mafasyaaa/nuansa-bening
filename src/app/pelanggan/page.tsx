import { AppShell } from "@/components/AppShell";
import { CustomersClient } from "@/components/CustomersClient";
import { getWorkspaceData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const data = await getWorkspaceData();

  return (
    <AppShell
      businessName={data.settings.business_name}
      userEmail={data.userEmail}
      isPreviewMode={data.isPreviewMode}
      title="Pelanggan & Jadwal Perawatan"
      subtitle="Jadwal perawatan berikutnya otomatis dihitung 3 bulan setelah pekerjaan selesai"
    >
      <CustomersClient customers={data.customers} todayISO={data.todayISO} />
    </AppShell>
  );
}
