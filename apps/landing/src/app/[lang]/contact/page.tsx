import { contact } from '@/content/contact';
import { textPage } from '@/components/textPage';

const page = textPage(contact, 'contact/');
export const generateMetadata = page.generateMetadata;
export default page.Page;
