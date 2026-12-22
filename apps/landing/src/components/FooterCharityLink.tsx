"use client";
import { Link } from "@jazlah/ui";
import { common } from "@/content/common";
import { useFeature } from "@/features/settings/useFeatures";
import { url, type Locale } from "@/site";

export function FooterCharityLink({ lang }: { lang: Locale }) {
  const charityOn = useFeature("charity") === true;
  if (!charityOn) return null;
  return (
    <li>
      <Link href={url(lang, "charity/")} className="footer-link">
        {common[lang].nav.charity}
      </Link>
    </li>
  );
}
