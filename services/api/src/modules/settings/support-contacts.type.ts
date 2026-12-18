/** How customers reach support: Saudi mobiles in E.164, each null when not offered. */
export type SupportContacts = Readonly<{
  whatsapp: string | null;
  phone: string | null;
}>;
