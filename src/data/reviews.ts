/**
 * Customer reviews shown on /reviews. Only add real reviews.
 *
 * - `quote`   the customer's exact words (shown in quotation marks)
 * - `summary` our own short description of a review (shown without quotation marks, labelled "In short")
 *
 * To show a review in full, replace its `summary` with `quote`.
 * The overall rating and count are in src/config/business.ts (googleReviews).
 */
export type ReviewTag = 'Many brands' | 'Affordable' | 'Local favourite';
interface Base { id: string; author: string; stars: 1 | 2 | 3 | 4 | 5; tags: ReviewTag[] }
export type Review = Base & ({ quote: string; summary?: never } | { summary: string; quote?: never });

export const reviews: Review[] = [
  { id: 'piyush-ranjan', author: 'Piyush Ranjan', stars: 5, tags: ['Many brands', 'Affordable'], quote: 'All brands in 1 showroom at affordable price.' },
  { id: 'pradip-kumar', author: 'Pradip Kumar', stars: 5, tags: ['Many brands', 'Local favourite'], summary: 'Counts SAARAN among the best tile shops in the Saran district, with the brands gathered in one place.' },
  { id: 'rashmi-raj', author: 'Rashmi Raj', stars: 5, tags: ['Many brands', 'Affordable'], summary: 'Points to the range of brands in a single showroom, and finds it affordable.' },
  { id: 'sudhanshu-raj', author: 'Sudhanshu Raj', stars: 5, tags: ['Many brands'], summary: 'Likes that the different brands are all available together.' },
  { id: 'rohit-yadav', author: 'Rohit Yadav', stars: 5, tags: ['Many brands'], summary: 'Highlights the full spread of tile brands at one address.' },
];

export const featuredReview = reviews.find((r) => r.quote)!;
export const reviewTags = [...new Set(reviews.flatMap((r) => r.tags))];
