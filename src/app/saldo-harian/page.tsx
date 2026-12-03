import { AppShell } from "@/components/AppShell";
import { DailyLedgerClient } from "@/components/DailyLedgerClient";
import { getWorkspaceData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function DailyLedgerPage() {
  const data = await getWorkspaceData();

  return (
    <AppShell
      businessName={data.settings.business_name}
      userEmail={data.userEmail}
      isPreviewMode={data.isPreviewMode}
      title="Saldo Harian (Buku Kas)"
      subtitle="Rekonsiliasi otomatis dari Kas Masuk dan Kas Keluar yang dipisah"
    >
      <DailyLedgerClient
        rows={data.ledger.rows}
        openingBalance={Number(data.settings.opening_balance)}
        totalCashIn={data.ledger.totalCashIn}
        totalCashOut={data.ledger.totalCashOut}
        currentBalance={data.ledger.currentBalance}
      />
    </AppShell>
  );
}
