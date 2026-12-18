import { listCompanies } from "@/lib/data/jobs-repo";
import { CompaniesClient } from "@/components/companies/CompaniesClient";

export const dynamic = "force-dynamic";

export default async function CompaniesPage() {
  const companies = await listCompanies();
  return <CompaniesClient companies={companies} />;
}
