/** Default Cart2Class contact details (admins can change them in Settings → Contact Info). */
export const CONTACT_INFO = {
  phone: "(251) 512-8277",
  phoneHref: "tel:+12515128277",
  email: "info@cart2class.com",
  addressLine1: "4049 US Highway 231",
  addressLine2: "Wetumpka, Alabama 36093",
  mapsHref: "https://maps.google.com/?q=4049+US+Highway+231,+Wetumpka,+AL+36093",
} as const;

export type ContactDetails = {
  phone: string;
  phoneHref: string | null;
  email: string;
  emailHref: string | null;
  addressLine1: string;
  addressLine2: string;
  mapsHref: string | null;
};

/** Turns the saved settings into display text and working links. Empty fields stay empty (hidden). */
export function contactDetails(s: {
  contactPhone?: string;
  contactEmail?: string;
  contactAddressLine1?: string;
  contactAddressLine2?: string;
}): ContactDetails {
  const phone = (s.contactPhone ?? "").trim();
  const email = (s.contactEmail ?? "").trim();
  const addressLine1 = (s.contactAddressLine1 ?? "").trim();
  const addressLine2 = (s.contactAddressLine2 ?? "").trim();
  const digits = phone.replace(/[^\d+]/g, "");
  const dial = digits.startsWith("+") ? digits : digits.length === 10 ? `+1${digits}` : digits;
  const address = [addressLine1, addressLine2].filter(Boolean).join(", ");
  return {
    phone,
    phoneHref: dial.replace(/\D/g, "").length >= 7 ? `tel:${dial}` : null,
    email,
    emailHref: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? `mailto:${email}` : null,
    addressLine1,
    addressLine2,
    mapsHref: address ? `https://maps.google.com/?q=${encodeURIComponent(address)}` : null,
  };
}
