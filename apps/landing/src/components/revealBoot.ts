// Not in Reveal.tsx: a value from a "use client" file reaches the browser as a reference to that file's script.
// When it resolves while React is hydrating <head>, React loses its place in the page and throws error #418.
export const REVEAL_BOOT = "document.documentElement.classList.add('js')";
