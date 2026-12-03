import { AppShell } from "@/components/AppShell";
import { CashInClient } from "@/components/CashInClient";
import { getWorkspaceData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function CashInPage({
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
      title="Kas Masuk"
      subtitle="Pencatatan khusus uang masuk (pelunasan tagihan, cicilan, dan pemasukan lain)"
    >
      <CashInClient
        cashIn={data.cashIn}
        orders={data.orders}
        todayISO={data.todayISO}
        initialOrderId={params.order}
      />
    </AppShell>
  );
}
