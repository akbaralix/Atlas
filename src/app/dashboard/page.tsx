import { BuyerOverview } from "@/components/dashboard/buyer-overview";
import { SupplierOverview } from "@/components/dashboard/supplier-overview";
import { requireUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";

export default async function DashboardPage() {
  const [session, { t, locale }] = await Promise.all([requireUser(), getI18n()]);
  return session.profile.role === "supplier" ? (
    <SupplierOverview session={session} t={t} locale={locale} />
  ) : (
    <BuyerOverview session={session} t={t} locale={locale} />
  );
}
