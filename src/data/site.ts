import type { RoomType } from '../types';
import { asset } from '../lib/asset';

/** Photos of real SAARAN showroom display rooms (from "SAARAN CERAMIC TILES MOCKUP.pdf"). */
export const showroom = (n: number, small = false) => asset(`/showroom/mock_${String(n).padStart(2, '0')}${small ? '_sm' : ''}.jpg`);

export const rooms: { id: string; studio: RoomType; title: string; blurb: string; image: string; credit?: string }[] = [
  { id: 'bathroom', studio: 'bathroom', title: 'Bathroom', blurb: 'Statement vanity walls, slip-aware floors', image: showroom(21) },
  { id: 'bedroom', studio: 'bedroom', title: 'Bedroom', blurb: 'Quiet wood looks and soft marbles', image: asset('/images/room-bedroom.jpg'), credit: 'Unsplash' },
  { id: 'kitchen', studio: 'kitchen', title: 'Kitchen', blurb: 'Backsplashes and hard-wearing floors', image: showroom(18) },
  { id: 'living', studio: 'living', title: 'Living Room', blurb: 'Large-format slabs, seamless flow', image: asset('/images/room-living.jpg'), credit: 'Unsplash' },
  { id: 'outdoor', studio: 'custom', title: 'Outdoor & Elevation', blurb: 'Rustic textures and stone cladding', image: showroom(33) },
  { id: 'commercial', studio: 'commercial', title: 'Commercial Spaces', blurb: 'Lobbies, offices and retail floors', image: asset('/images/room-commercial.jpg'), credit: 'Unsplash' },
];

/** Inspiration gallery — real showroom vignettes. */
export const gallery: { n: number; title: string; caption: string; tall?: boolean }[] = [
  { n: 0, title: 'Noir & Gold Vanity', caption: 'Black marble feature wall with statuario surround', tall: true },
  { n: 1, title: 'Botanical Powder Room', caption: 'Large-leaf decor tiles framing a floating basin', tall: true },
  { n: 3, title: 'Arched Aqua Bath', caption: 'Onyx-blue niche with white marble walls', tall: true },
  { n: 37, title: 'Indigo Banding', caption: 'Decor strips layered over calm white walls' },
  { n: 4, title: 'Sculpted Wave Wall', caption: 'Relief wall tiles above a utility counter', tall: true },
  { n: 21, title: 'Gilded Statuario Suite', caption: 'Gold-vein slabs with a sage accent vanity' },
  { n: 34, title: 'Stone Cladding Arches', caption: 'Elevation tiles in brick and stacked-stone looks' },
  { n: 26, title: 'Storm Marble Wall', caption: 'Bold grey veining against bright statuario', tall: true },
  { n: 13, title: 'Geometric Play', caption: 'Pattern tiles in navy, ochre and cream', tall: true },
  { n: 29, title: 'Pooja Alcove', caption: 'Layered arches in polished white marble', tall: true },
  { n: 18, title: 'Herringbone Kitchen', caption: 'Monochrome brick-bond backsplash' },
  { n: 24, title: 'Mandala Wash Area', caption: 'Encaustic-style wall with blue band accents' },
];
