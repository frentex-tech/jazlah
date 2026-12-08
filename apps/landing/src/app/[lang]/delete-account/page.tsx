import { deleteAccount } from '@/content/delete-account';
import { textPage } from '@/components/textPage';

const page = textPage(deleteAccount, 'delete-account/');
export const generateMetadata = page.generateMetadata;
export default page.Page;
