import { AppShell } from "@/components/AppShell";
import { OrdersClient } from "@/components/OrdersClient";
import { getWorkspaceData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const data = await getWorkspaceData();

  return (
    <AppShell
      businessName={data.settings.business_name}
      userEmail={data.userEmail}
      isPreviewMode={data.isPreviewMode}
      title="Pekerjaan & Tagihan"
      subtitle="Pantau status pekerjaan, sisa tagihan, dan profit bersih per pekerjaan"
    >
      <OrdersClient
        orders={data.orders}
        customers={data.customers}
        settings={data.settings}
        todayISO={data.todayISO}
      />
    </AppShell>
  );
}
