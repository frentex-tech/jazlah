import type { ReservedAnimalPhotoFile } from '../reserved-animal-photo-file.type';

export const RESERVED_ANIMAL_PHOTOS = Symbol('RESERVED_ANIMAL_PHOTOS');

/** Animals' photos (the media module). The caller checks who may read one before asking for its link. */
export interface ReservedAnimalPhotos {
  /** The uploaded file with this id; null for none. */
  findFile(id: string): Promise<ReservedAnimalPhotoFile | null>;
  /** A presigned GET of each ready file among `ids`, by id; others are left out. */
  linksOf(ids: readonly string[]): Promise<ReadonlyMap<string, string>>;
}
