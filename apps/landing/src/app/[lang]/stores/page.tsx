import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { storesCopy } from '@/content/stores';
import { StoresDirectory } from '@/features/stores/StoresDirectory';
import { langOf, pageMetadata, type LangParams } from '@/seo';

export async function generateMetadata({ params }: LangParams) {
  const lang = await langOf(params);
  const t = storesCopy[lang].meta;
  return pageMetadata(lang, 'stores/', t.title, t.description);
}

export default async function StoresPage({ params }: LangParams) {
  const lang = await langOf(params);
  return (
    <>
      <Header lang={lang} path="stores/" />
      <main id="main" className="on-light min-h-page">
        <StoresDirectory lang={lang} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
