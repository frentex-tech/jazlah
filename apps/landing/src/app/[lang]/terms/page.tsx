import { LEGAL_UPDATED } from '@/site';
import { terms } from '@/content/terms';
import { textPage } from '@/components/textPage';

export const revalidate = 300;

const page = textPage(terms, 'terms/', LEGAL_UPDATED, 'terms');
export const generateMetadata = page.generateMetadata;
export default page.Page;
