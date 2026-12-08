// Shared wedding configuration + guest personalisation helpers.
// Used by both the invitation (App.tsx) and the link generator (Admin.tsx).

export const INVITATION = {
  couple: {
    bride: "Ahinsa",
    groom: "Arunith",
  },
  parents: {
    bride: {
      father: "Mr. J.B. Geeth Manjula",
      mother: "Mrs. R.A. Piumi Suhandika",
    },
    groom: {
      father: "Mr. R.A. Bandula Anura Kumara",
      mother: "Mrs. S.A. Annie Senanayake",
    },
  },
  date: {
    displayNumeric: "02 . 01 . 2027",
    displayLong: "Saturday, 2nd January 2027",
    displayTime: "6.00 PM – 12.00 AM",
    countdownTarget: "2027-01-02T18:00:00+05:30",
  },
  venue: {
    name: "Marasinghe Family Restaurant",
    city: "",
    mapQuery: "Marasinghe Family Restaurant, Sri Lanka",
    googleMapsLink: "https://www.google.com/maps/search/?api=1&query=Marasinghe+Family+Restaurant+Sri+Lanka",
  },
  // Add contact lines here (e.g. "Arunith - 07X XXX XXXX"); the section is hidden while empty.
  rsvpContacts: [] as string[],
};

export const GUEST_PREFIXES = ["Mr.", "Mrs.", "Miss", "Mr. & Mrs.", "Family", "Dear"] as const;
export type GuestPrefix = (typeof GUEST_PREFIXES)[number];

/** Collapse whitespace and drop a leading "Dear" the user may have typed into the name itself. */
export function cleanGuestName(name: string): string {
  return name.trim().replace(/\s+/g, " ").replace(/^dear\s+/i, "").trim();
}

/**
 * Combine prefix + name into the name shown to the guest.
 * "Dear" is a message style only, so it never becomes part of the display name.
 */
export function buildDisplayName(prefix: GuestPrefix, rawName: string): string {
  const name = cleanGuestName(rawName);
  if (!name) return "";

  switch (prefix) {
    case "Family":
      return `${name} and Family`;
    case "Dear":
      return name;
    default:
      return `${prefix} ${name}`;
  }
}

/** The greeting already starts with "Dear", so it is added exactly once here. */
export function buildGreeting(displayName: string): string {
  return `Dear ${displayName} ❤️`;
}

/** encodeURIComponent leaves !'()* untouched; encode them too so chat apps don't cut the link short. */
function encodePathSegment(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

export function buildInvitationLink(baseUrl: string, displayName: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/${encodePathSegment(displayName)}`;
}

export function buildInvitationMessage(displayName: string, link: string): string {
  return `${buildGreeting(displayName)}

With joyful hearts, we warmly invite you to celebrate one of the most special days of our lives as we begin our journey together.

Please view our wedding invitation and all the event details through the link below 🌐:

${link}

Your presence would truly mean the world to us, and we would be honored to celebrate this beautiful moment together.

With love,
❤️ ${INVITATION.couple.groom} & ${INVITATION.couple.bride}`;
}

/** Read the guest's display name from the URL: /{name} (also accepts the older ?prefix=&name= form). */
export function readGuestNameFromUrl(): string {
  const segment = window.location.pathname.replace(/^\/+|\/+$/g, "");

  if (segment && !segment.includes("/") && segment.toLowerCase() !== "admin") {
    try {
      return cleanGuestName(decodeURIComponent(segment));
    } catch {
      return cleanGuestName(segment);
    }
  }

  const params = new URLSearchParams(window.location.search);
  const legacyName = params.get("name");
  const legacyPrefix = params.get("prefix") as GuestPrefix | null;
  if (legacyName) {
    return buildDisplayName(
      legacyPrefix && (GUEST_PREFIXES as readonly string[]).includes(legacyPrefix) ? legacyPrefix : "Dear",
      legacyName,
    );
  }

  return "";
}
