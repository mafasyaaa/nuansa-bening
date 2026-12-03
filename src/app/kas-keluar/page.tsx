import { AppShell } from "@/components/AppShell";
import { CashOutClient } from "@/components/CashOutClient";
import { getWorkspaceData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function CashOutPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const [data, params] = await Promise.all([getWorkspaceData(), searchParams]);

  return (
    <AppShell
      businessName={data.settings.business_name}
      userEmail={data.userEmail}
      isPreviewMode={data.isPreviewMode}
      title="Kas Keluar"
      subtitle="Pencatatan khusus biaya operasional, bahan/obat, gaji, kasbon, dan biaya job"
    >
      <CashOutClient
        cashOut={data.cashOut}
        orders={data.orders}
        todayISO={data.todayISO}
        initialOrderId={params.order}
      />
    </AppShell>
  );
}
