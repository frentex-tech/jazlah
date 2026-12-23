import { LEGAL_UPDATED } from '@/site';
import { privacy } from '@/content/privacy';
import { textPage } from '@/components/textPage';

export const revalidate = 300;

const page = textPage(privacy, 'privacy/', LEGAL_UPDATED, 'privacy');
export const generateMetadata = page.generateMetadata;
export default page.Page;
