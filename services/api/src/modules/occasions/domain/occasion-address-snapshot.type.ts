/** The delivery address as it was at `POST`: editing the saved address later changes nothing. */
export type OccasionAddressSnapshot = Readonly<{
  label: string;
  city: string | null;
  district: string | null;
  /** The address written out on one line. */
  text: string;
  latitude: number;
  longitude: number;
}>;
