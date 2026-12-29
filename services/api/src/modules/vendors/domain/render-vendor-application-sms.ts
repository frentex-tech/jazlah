/**
 * The approval SMS (vendor-emails.md §6): Arabic, no link, under 70 characters (one
 * Arabic SMS part). `withEmail`: the application has a contact email, which carries the
 * details.
 */
export function renderVendorApplicationSms(
  number: string,
  withEmail: boolean,
): string {
  return withEmail
    ? `جزلة: تم قبول طلبك ${number}. التفاصيل في بريدك.`
    : `جزلة: تم قبول طلبك ${number}. ادخل إلى لوحة التاجر برقم جوالك.`;
}
