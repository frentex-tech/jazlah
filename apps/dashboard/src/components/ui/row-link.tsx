import type { ComponentProps } from 'react';
import { Link } from '@/i18n/navigation';

/**
 * A link inside a DataTable row (a cell or `rowActions`): the locale-aware Link without prefetching. A row link mounts on
 * the client when the rows load, so its viewport prefetch (the `loading.tsx` shell of a dynamic page) starts as it
 * appears, and a click soon after was sometimes dropped by the Next 15.5 router: no URL change and no error (#620; about
 * 1 click in 3 in the contract tests). Without the prefetch the click fetches the page itself, and a list no longer fires a
 * prefetch per row.
 */
export function RowLink(props: Omit<ComponentProps<typeof Link>, 'prefetch'>) {
  return <Link {...props} prefetch={false} />;
}
