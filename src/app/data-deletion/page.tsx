import { PolicyPage, policyMetadata } from "@/components/public/policy-page";

export const generateMetadata = () => policyMetadata("data-deletion");

export default function DataDeletionPage() {
  return <PolicyPage slug="data-deletion" />;
}
