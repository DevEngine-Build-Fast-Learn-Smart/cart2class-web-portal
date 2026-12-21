import { PolicyPage, policyMetadata } from "@/components/public/policy-page";

export const generateMetadata = () => policyMetadata("acceptable-use");

export default function AcceptableUsePage() {
  return <PolicyPage slug="acceptable-use" />;
}
