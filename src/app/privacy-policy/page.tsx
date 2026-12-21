import { PolicyPage, policyMetadata } from "@/components/public/policy-page";

export const generateMetadata = () => policyMetadata("privacy-policy");

export default function PrivacyPolicyPage() {
  return <PolicyPage slug="privacy-policy" />;
}
