export type AudienceFilter = 'EVERYONE' | 'MEN' | 'WOMEN';

export type CategoryFilter =
  | 'ALL'
  | 'Y2K'
  | 'OUTERWEAR'
  | 'TECHWEAR'
  | 'DENIM'
  | 'HOODIES'
  | 'TRACK'
  | 'ARCHIVE';

export type GarmentCategory =
  | 'OUTERWEAR'
  | 'TOP'
  | 'LAYERING'
  | 'TROUSERS'
  | 'DENIM'
  | 'FOOTWEAR'
  | 'ACCESSORY';

export interface GarmentPiece {
  id: string;
  category: GarmentCategory;
  name: string;
  spec: string;
  price: number;
  sizes: string[];
  thumbnail: string;
  /** Hotspot position relative to the trimmed hero model image (0-100%) */
  hotspot: {
    x: number;
    y: number;
    labelSide: 'left' | 'right';
  };
}

export interface RunwayLook {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  dropCode: string;
  audience: 'MEN' | 'WOMEN';
  categories: CategoryFilter[];
  heroImage: string;
  walkImage: string;
  heroVideo?: string;
  heroVideoPoster?: string;
  accentColor: string;
  editorialNote: string;
  pieces: GarmentPiece[];
}

export interface CartItem {
  lookId: string;
  lookNumber: string;
  lookTitle: string;
  piece: GarmentPiece;
  size: string;
  quantity: number;
}
