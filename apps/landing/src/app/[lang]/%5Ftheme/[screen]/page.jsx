import Home, { generateMetadata as homeMetadata } from '../../page';
import Products, { generateMetadata as ProductsMetadata } from '../../products/page';
import Item, { generateMetadata as ItemMetadata } from '../../products/item/page';
import Gallery, { generateMetadata as GalleryMetadata } from '../../_gallery/page';
import Preview from './Preview';

const screens = { home: Home, products: Products, item: Item, gallery: Gallery };
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(screens).map(screen => ({ screen }));
export async function generateMetadata({ params }) {
  const metadata = { home: homeMetadata, products: ProductsMetadata, item: ItemMetadata, gallery: GalleryMetadata };
  const { title } = await metadata[(await params).screen]({ params });
  return { title, robots: { index: false, follow: false } };
}

export default async function ThemePage({ params }) {
  const Screen = screens[(await params).screen];
  return <><Preview /><Screen params={params} /></>;
}
