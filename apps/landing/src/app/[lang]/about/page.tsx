import { LegalPage } from "@/components/LegalPage";
import { common } from "@/content/common";
import { langOf, pageMetadata, type LangParams } from "@/seo";
export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params),
    t = common[lang];
  return pageMetadata(lang, "about/", t.nav.about, t.footer.about);
}
export default async function About({ params }: LangParams) {
  const lang = await langOf(params),
    t = common[lang];
  return (
    <LegalPage lang={lang} path="about/" title={t.nav.about}>
      <p>{t.footer.about}</p>
      <p>{t.footer.coverage}</p>
    </LegalPage>
  );
}
