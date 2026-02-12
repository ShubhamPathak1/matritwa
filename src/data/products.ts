// Types are now primarily in src/lib/database.ts (DbProduct, DbProfile, etc.)
// This file keeps constants and helper types used across the UI

export const HERO_IMAGE = 'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912730544_69be9f84.jpg';

export const categories = [
  { id: 'clothes', label: 'Baby Clothes', icon: 'clothes', color: 'from-pink-100 to-rose-50', iconColor: 'text-pink-500' },
  { id: 'toys', label: 'Toys & Books', icon: 'toys', color: 'from-amber-100 to-yellow-50', iconColor: 'text-amber-500' },
  { id: 'gear', label: 'Gear & Equipment', icon: 'gear', color: 'from-sky-100 to-blue-50', iconColor: 'text-sky-500' },
  { id: 'maternity', label: 'Maternity & Nursing', icon: 'maternity', color: 'from-violet-100 to-purple-50', iconColor: 'text-violet-500' },
];

export const conditions = ['Like New', 'Gently Used', 'Well-Loved'] as const;

export const categoryLabels: Record<string, string> = {
  clothes: 'Baby Clothes',
  toys: 'Toys & Books',
  gear: 'Gear & Equipment',
  maternity: 'Maternity & Nursing',
};

// Default product images for listing creation
export const defaultProductImages = [
  'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912794323_bbb5116c.png',
  'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912786741_1c7d46de.jpg',
  'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912794245_1d4d0d3f.jpg',
  'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912808773_f13136d5.jpg',
  'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912832325_e068120c.jpg',
];
