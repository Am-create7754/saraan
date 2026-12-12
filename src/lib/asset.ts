/**
 * Prefix a file in /public with the site's base path, so the site works both at the root of a
 * domain ("/") and inside a sub-folder such as GitHub Pages ("/saraan/").
 */
export const asset = (path: string) => (path.startsWith('/') ? import.meta.env.BASE_URL + path.slice(1) : path);
