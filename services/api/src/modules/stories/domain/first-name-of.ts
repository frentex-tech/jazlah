/** The first word of a customer's name: all the public feed shows of who posted (privacy). */
export function firstNameOf(name: string): string {
  return name.trim().split(/\s+/u)[0] ?? '';
}
