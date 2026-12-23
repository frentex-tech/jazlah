import type { BadgeTone } from "@jazlah/ui";
import {
  complaintsCopy,
  type ComplaintRefundDestinationKey,
  type ComplaintStatusKey,
  type ComplaintTypeKey,
} from "@/content/complaints";
import type { Locale } from "@/site";

export function complaintStatusBadgeTone(status: string): BadgeTone {
  switch (status as ComplaintStatusKey) {
    case "open":
      return "warning";
    case "in_review":
      return "info";
    case "resolved":
      return "success";
    case "rejected":
      return "danger";
    default:
      return "neutral";
  }
}

export function complaintStatusLabel(lang: Locale, status: string): string {
  const map = complaintsCopy[lang].statuses as Record<string, string>;
  return map[status] ?? status;
}

export function complaintTypeLabel(lang: Locale, type: string): string {
  const map = complaintsCopy[lang].types as Record<string, string>;
  return map[type as ComplaintTypeKey] ?? type;
}

export function complaintRefundDestinationLabel(
  lang: Locale,
  destination: string,
): string {
  const map = complaintsCopy[lang].refundDestinations as Record<
    string,
    string
  >;
  return map[destination as ComplaintRefundDestinationKey] ?? destination;
}
