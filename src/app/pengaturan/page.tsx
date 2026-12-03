import { AppShell } from "@/components/AppShell";
import { SettingsClient } from "@/components/SettingsClient";
import { getWorkspaceData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const data = await getWorkspaceData();

  return (
    <AppShell
      businessName={data.settings.business_name}
      userEmail={data.userEmail}
      isPreviewMode={data.isPreviewMode}
      title="Pengaturan & Audit Log"
      subtitle="Atur saldo awal, tarif standar layanan, dan pantau riwayat perubahan data"
    >
      <SettingsClient settings={data.settings} auditLogs={data.auditLogs} />
    </AppShell>
  );
}
