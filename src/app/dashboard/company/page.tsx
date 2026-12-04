import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CompanyForm } from "@/components/dashboard/company/company-form";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).company.title };
}

export default async function CompanyPage() {
  const [session, t] = await Promise.all([requireUser("/dashboard/company"), getDictionary()]);
  const company = session.company;
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={company ? t.company.title : t.company.createTitle}
        description={company ? t.company.subtitle : t.company.createSubtitle}
        actions={
          company &&
          session.profile.role === "supplier" && (
            <Button asChild variant="secondary">
              <Link href={`/suppliers/${company.id}`}>
                <ExternalLink /> {t.company.viewPublic}
              </Link>
            </Button>
          )
        }
      />
      <CompanyForm key={company?.id ?? "new"} company={company} role={session.profile.role} defaultEmail={session.email} />
    </div>
  );
}
