import { AppShell } from "@/components/AppShell";
import { CashOutClient } from "@/components/CashOutClient";
import { getWorkspaceData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function CashOutPage() {
  const data = await getWorkspaceData();

  return (
    <AppShell
      businessName={data.settings.business_name}
      userEmail={data.userEmail}
      isPreviewMode={data.isPreviewMode}
      title="Kas Keluar"
      subtitle="Pencatatan khusus biaya operasional, bahan/obat, gaji, dan kasbon"
    >
      <CashOutClient cashOut={data.cashOut} todayISO={data.todayISO} />
    </AppShell>
  );
}
