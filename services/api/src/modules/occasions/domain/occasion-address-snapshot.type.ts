/** The delivery address as it was at `POST`: editing the saved address later changes nothing. */
export type OccasionAddressSnapshot = Readonly<{
  label: string;
  city: string | null;
  district: string | null;
  /** The address written out on one line. */
  text: string;
  /** The street as given (null when not given); absent on a snapshot taken before QA N-8. */
  street?: string | null;
  /** The building as given (null when not given); absent on a snapshot taken before QA N-8. */
  building?: string | null;
  latitude: number;
  longitude: number;
}>;
