import { listFreelanceProjects, listFreelancerProfiles } from "@/lib/data/marketplace-repo";
import { FreelanceClient } from "@/components/freelance/FreelanceClient";

export const dynamic = "force-dynamic";

export default async function FreelancePage() {
  const [projects, freelancers] = await Promise.all([
    listFreelanceProjects(),
    listFreelancerProfiles(),
  ]);

  return <FreelanceClient initialProjects={projects} initialFreelancers={freelancers} />;
}
