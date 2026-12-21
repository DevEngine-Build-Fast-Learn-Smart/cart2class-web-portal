import { PolicyPage, policyMetadata } from "@/components/public/policy-page";

export const generateMetadata = () => policyMetadata("terms-and-conditions");

export default function TermsPage() {
  return <PolicyPage slug="terms-and-conditions" />;
}
