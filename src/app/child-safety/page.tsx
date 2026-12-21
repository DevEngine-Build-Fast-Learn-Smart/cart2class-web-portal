import { PolicyPage, policyMetadata } from "@/components/public/policy-page";

export const generateMetadata = () => policyMetadata("child-safety");

export default function ChildSafetyPage() {
  return <PolicyPage slug="child-safety" />;
}
