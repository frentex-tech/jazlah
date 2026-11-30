/** What a customer posts (CreateStoryUseCase). */
export type CreateStoryInput = Readonly<{
  userId: string;
  orderId: string;
  mediaId: string;
  caption: string | null;
}>;
