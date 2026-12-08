import { LEGAL_UPDATED } from '@/site';
import { privacy } from '@/content/privacy';
import { textPage } from '@/components/textPage';

const page = textPage(privacy, 'privacy/', LEGAL_UPDATED);
export const generateMetadata = page.generateMetadata;
export default page.Page;
