export interface CategoryDef {
  slug: string;
  label: string;
  listingType: '3d-model' | 'material';
}

// Arborescence complète issue de l'exploration (2026-06-15)
// Niveau 2 : sous-catégories de 3D et Matériaux
export const CATEGORIES: CategoryDef[] = [
  // 3D Models (~309 000 listings)
  { slug: 'buildings-architecture',  label: 'Buildings & Architecture',    listingType: '3d-model' },
  { slug: 'characters-creatures',    label: 'Characters & Creatures',      listingType: '3d-model' },
  { slug: 'clothing-accessories',    label: 'Clothing & Accessories',      listingType: '3d-model' },
  { slug: 'electronics-technology',  label: 'Electronics & Technology',    listingType: '3d-model' },
  { slug: 'environments',            label: 'Environments',                listingType: '3d-model' },
  { slug: 'food-drink',              label: 'Food & Drink',                listingType: '3d-model' },
  { slug: 'furniture-fixtures',      label: 'Furniture & Fixtures',        listingType: '3d-model' },
  { slug: 'nature-plants',           label: 'Nature & Plants',             listingType: '3d-model' },
  { slug: 'objects-decor',           label: 'Tools, Objects & Decor',      listingType: '3d-model' },
  { slug: 'vehicles-transportation', label: 'Vehicles & Transportation',   listingType: '3d-model' },
  { slug: 'weapons-combat',          label: 'Weapons & Combat',            listingType: '3d-model' },

  // Materials & Textures (~22 000 listings)
  { slug: 'art-traditional',         label: 'Art & Traditional',           listingType: 'material' },
  { slug: 'building-human-made',     label: 'Building & Human Made',       listingType: 'material' },
  { slug: 'damage-grunge',           label: 'Damage & Grunge',             listingType: 'material' },
  { slug: 'fabric-clothing',         label: 'Fabric & Clothing',           listingType: 'material' },
  { slug: 'nature-terrain',          label: 'Nature & Terrain',            listingType: 'material' },
  { slug: 'organic',                 label: 'Organic',                     listingType: 'material' },
  { slug: 'variety',                 label: 'Variety',                     listingType: 'material' },
];

// Catégories analysées en détail pour le rapport niveau 2 (tags)
// À affiner avec le collègue selon ses priorités
export const ANALYSIS_TARGETS: CategoryDef[] = [
  { slug: 'weapons-combat',       label: 'Weapons & Combat',    listingType: '3d-model' },
  { slug: 'nature-plants',        label: 'Nature & Plants',     listingType: '3d-model' },
  { slug: 'furniture-fixtures',   label: 'Furniture & Fixtures',listingType: '3d-model' },
  { slug: 'nature-terrain',       label: 'Nature & Terrain',    listingType: 'material' },
];
