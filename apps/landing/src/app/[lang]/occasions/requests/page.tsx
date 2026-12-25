import { AccountShell } from "@/components/AccountShell";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { occasionsCopy } from "@/content/occasions";
import { OccasionRequestsList } from "@/features/occasions/OccasionRequestsList";
import { langOf, pageMetadata, type LangParams } from "@/seo";

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  return pageMetadata(
    lang,
    "occasions/requests/",
    occasionsCopy[lang].meta.requestsTitle,
    occasionsCopy[lang].meta.requestsDescription,
  );
}

export default async function Page({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="occasions/requests/" />
      <AccountShell
        lang={lang}
        path="occasions/requests/"
        title={occasionsCopy[lang].list.title}
      >
        <OccasionRequestsList lang={lang} />
      </AccountShell>
      <Footer lang={lang} />
    </>
  );
}
