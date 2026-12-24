// The kitchens screens' Riyadh clock (KIT-DSH-1): the frames write the long Arabic period by part of day
// («11:30 صباحًا», «1:00 ظهرًا»), where Intl's own `dayPeriod` gives «1:00 بعد الظهر» and «5:30 في الصباح».

/** «12:30 ظهرًا» (`long`) or «9:52 ص» in Arabic, «12:30 PM» in English, in Riyadh time. */
export function riyadhClock(iso: string, locale: string, long = true) {
  const d = new Date(iso);
  const hm = new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Riyadh' });
  if (locale === 'en' || !long) return hm.format(d);
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Riyadh' }).format(d));
  const time = hm.formatToParts(d).filter((p) => p.type === 'hour' || p.type === 'minute' || (p.type === 'literal' && p.value.includes(':'))).map((p) => p.value).join('');
  return `${time} ${h < 12 ? 'صباحًا' : h < 15 ? 'ظهرًا' : h < 18 ? 'عصرًا' : 'مساءً'}`;
}
