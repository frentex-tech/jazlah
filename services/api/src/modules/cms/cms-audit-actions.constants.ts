/** What the cms module writes to the audit log (`action`, with its `entity`). */
export const CMS_AUDIT = {
  bannerCreated: { action: 'cms.banner.created', entity: 'cms_banner' },
  bannerUpdated: { action: 'cms.banner.updated', entity: 'cms_banner' },
  bannerDeleted: { action: 'cms.banner.deleted', entity: 'cms_banner' },
  popupCreated: { action: 'cms.popup.created', entity: 'cms_popup' },
  popupUpdated: { action: 'cms.popup.updated', entity: 'cms_popup' },
  popupDeleted: { action: 'cms.popup.deleted', entity: 'cms_popup' },
  pageUpdated: { action: 'cms.page.updated', entity: 'cms_page' },
} as const;
