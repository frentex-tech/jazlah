import { formatNumber } from '@jazlah/ui/format';
import type { Locale } from '@/site';

export const storesCopy = {
  ar: {
    meta: {
      title: 'المتاجر الشريكة | جزلة',
      description: 'تصفّح الملاحم ومتاجر اللحوم الشريكة في جزلة واختر متجرك المفضّل.',
    },
    itemMeta: {
      title: 'متجر في جزلة',
      description: 'تصفّح منتجات المتجر وتقييمات العملاء على جزلة.',
    },
    title: 'المتاجر الشريكة',
    lead: 'اختر متجرك من الملاحم وتجار المواشي في جزلة، وتصفّح منتجاته.',
    breadcrumbs: 'مسار التنقل',
    home: 'الرئيسية',
    cityFilter: 'المدينة',
    allCities: 'كل المدن',
    productCount: (n: number) =>
      n === 1 ? 'منتج واحد' : n === 2 ? 'منتجان' : n % 100 >= 3 && n % 100 <= 10 ? `${formatNumber(n)} منتجات` : `${formatNumber(n)} منتج`,
    searchRegion: 'البحث في المتاجر',
    searchLabel: 'ابحث عن متجر',
    searchPlaceholder: 'ابحث باسم المتجر',
    loading: 'جارٍ تحميل المتاجر',
    loadMore: 'عرض المزيد من المتاجر',
    loadingMore: 'جارٍ التحميل...',
    searchingMore: 'نبحث في باقي المتاجر...',
    retry: 'إعادة المحاولة',
    error: {
      title: 'تعذّر تحميل المتاجر',
      description: 'تأكد من اتصالك بالإنترنت وحاول مرة ثانية.',
      rateLimited: (seconds: string) => `طلبات كثيرة في وقت قصير. حاول مرة ثانية بعد ${seconds} ثانية.`,
    },
    storeError: {
      title: 'تعذّر تحميل المتجر',
      description: 'تأكد من اتصالك بالإنترنت وحاول مرة ثانية.',
      rateLimited: (seconds: string) => `طلبات كثيرة في وقت قصير. حاول مرة ثانية بعد ${seconds} ثانية.`,
    },
    productsError: 'تعذّر تحميل منتجات المتجر',
    storeMissing: {
      title: 'هذا المتجر غير متاح',
      description: 'قد يكون الرابط غير صحيح، أو توقّف المتجر عن البيع في جزلة.',
    },
    empty: {
      title: 'لا توجد متاجر متاحة حاليًا',
      description: 'نعمل على إضافة ملاحم جديدة قريبًا، ارجع لنا لاحقًا.',
      cta: 'تصفّح المنتجات',
    },
    noMatch: {
      title: 'ما لقينا متجر بهذا الاسم',
      description: 'جرّب كلمة أو مدينة ثانية، أو اعرض كل المتاجر.',
      clear: 'عرض كل المتاجر',
    },
    productsHeading: 'منتجات المتجر',
    categoriesLabel: 'تصنيفات منتجات المتجر',
    allCategories: 'الكل',
    loadMoreProducts: 'عرض المزيد من المنتجات',
    noProducts: {
      title: 'لا توجد منتجات معروضة حاليًا',
      description: 'هذا المتجر لم يعرض منتجات بعد، أو أن منتجاته غير متاحة حاليًا.',
      browseAll: 'تصفّح كل المنتجات',
    },
    noCategoryProducts: {
      title: 'لا توجد منتجات في هذا التصنيف',
      description: 'جرّب تصنيفًا آخر أو اعرض كل منتجات المتجر.',
      showAll: 'كل منتجات المتجر',
    },
  },
  en: {
    meta: {
      title: 'Partner stores | Jazla',
      description: 'Browse the butchers and livestock traders on Jazla and pick your favourite store.',
    },
    itemMeta: {
      title: 'Store on Jazla',
      description: 'Browse this store’s products and customer reviews on Jazla.',
    },
    title: 'Partner stores',
    lead: 'Choose from the butchers and livestock traders on Jazla and explore each store’s products.',
    breadcrumbs: 'Breadcrumb',
    home: 'Home',
    cityFilter: 'City',
    allCities: 'All cities',
    productCount: (n: number) => (n === 1 ? '1 product' : `${formatNumber(n)} products`),
    searchRegion: 'Search stores',
    searchLabel: 'Search for a store',
    searchPlaceholder: 'Search by store name',
    loading: 'Loading stores',
    loadMore: 'Load more stores',
    loadingMore: 'Loading...',
    searchingMore: 'Searching the other stores...',
    retry: 'Try again',
    error: {
      title: 'Could not load stores',
      description: 'Check your internet connection and try again.',
      rateLimited: (seconds: string) => `Too many requests. Please try again in ${seconds} seconds.`,
    },
    storeError: {
      title: 'Could not load this store',
      description: 'Check your internet connection and try again.',
      rateLimited: (seconds: string) => `Too many requests. Please try again in ${seconds} seconds.`,
    },
    productsError: 'Could not load the store’s products',
    storeMissing: {
      title: 'This store is not available',
      description: 'The link may be wrong, or the store no longer sells on Jazla.',
    },
    empty: {
      title: 'No stores available right now',
      description: 'New partner butchers are joining soon. Please check back later.',
      cta: 'Browse products',
    },
    noMatch: {
      title: 'No stores match your search',
      description: 'Try another name or city, or view all stores.',
      clear: 'Show all stores',
    },
    productsHeading: 'Store products',
    categoriesLabel: 'Store product categories',
    allCategories: 'All',
    loadMoreProducts: 'Load more products',
    noProducts: {
      title: 'No products available right now',
      description: 'This store has no listed products at the moment.',
      browseAll: 'Browse all products',
    },
    noCategoryProducts: {
      title: 'No products in this category',
      description: 'Try another category or view all products from this store.',
      showAll: 'All store products',
    },
  },
} satisfies Record<Locale, unknown>;
