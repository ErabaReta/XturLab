import type { Horizontal } from '../coords/horizontal';

export type SkyObjectKind = 'sun' | 'moon';

/** Something to draw on the sky. Positions are apparent (refracted), as the eye sees them. */
export interface SkyObject {
  id: string;
  kind: SkyObjectKind;
  horizontal: Horizontal;
}
