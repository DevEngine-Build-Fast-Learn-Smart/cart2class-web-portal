import { PolicyPage, policyMetadata } from "@/components/public/policy-page";

export const generateMetadata = () => policyMetadata("contact");

export default function ContactPage() {
  return <PolicyPage slug="contact" />;
}
