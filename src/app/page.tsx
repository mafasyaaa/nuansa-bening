import { AppShell } from "@/components/AppShell";
import { DashboardClient } from "@/components/DashboardClient";
import { getWorkspaceData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const data = await getWorkspaceData();

  return (
    <AppShell
      businessName={data.settings.business_name}
      userEmail={data.userEmail}
      isPreviewMode={data.isPreviewMode}
      title="Dashboard Owner"
      subtitle="Ringkasan profit bersih, kas masuk, kas keluar, dan jadwal perawatan"
    >
      <DashboardClient
        todayISO={data.todayISO}
        currentBalance={data.ledger.currentBalance}
        customers={data.customers}
        orders={data.orders}
        cashIn={data.cashIn}
        cashOut={data.cashOut}
      />
    </AppShell>
  );
}
