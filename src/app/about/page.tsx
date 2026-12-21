import { PolicyPage, policyMetadata } from "@/components/public/policy-page";

export const generateMetadata = () => policyMetadata("about");

export default function AboutPage() {
  return <PolicyPage slug="about" />;
}
