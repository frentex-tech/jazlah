import type { DetectableContentType } from '@common/files/detectable-content-type.type';
import type { StorageVisibility } from '@integrations/storage';

/** What one upload purpose accepts, and where its files go. */
export type UploadPurposePolicy = Readonly<{
  /** public: product and catalog images (stable URL, later a CDN); private: everything else. */
  visibility: StorageVisibility;
  /** The types accepted, checked twice: declared (the upload policy) and real (first bytes). */
  contentTypes: readonly DetectableContentType[];
  maxSizeBytes: number;
  /** When set, videos need verified uncompressed fast-start duration metadata. */
  maxVideoDurationMs?: number;
  /**
   * The feature flag (one of the settings' FEATURE_FLAGS) the purpose needs: while it is
   * off, `requestUpload` answers FEATURE_DISABLED (`details.feature`).
   */
  feature?: string;
}>;
