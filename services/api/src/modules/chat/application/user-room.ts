/** A customer's socket room (`user:{id}`, realtime-rooms.ts). */
export function userRoom(userId: string): string {
  return `user:${userId}`;
}
