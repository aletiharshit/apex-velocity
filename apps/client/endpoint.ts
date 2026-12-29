/// <reference types="vite/client" />
const configured=import.meta.env.VITE_API_ORIGIN?.trim()
export const apiOrigin=configured?new URL(configured).origin:
  import.meta.env.DEV?location.protocol+'//'+location.hostname+':2567':location.origin
export const socketOrigin=apiOrigin.replace(/^http/,'ws')
