import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Renders overlays directly into <body>. The animated page wrapper (motion.main) carries
 * `will-change: transform`, which would otherwise make `position: fixed` children position
 * against the whole page instead of the screen.
 */
export default function Portal({ children }: { children: ReactNode }) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}
