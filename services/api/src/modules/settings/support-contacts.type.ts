/** How customers reach support, each null when not offered: WhatsApp a Saudi mobile in E.164; the phone also a landline (E.164) or a unified number (`920XXXXXX`). */
export type SupportContacts = Readonly<{
  whatsapp: string | null;
  phone: string | null;
}>;
