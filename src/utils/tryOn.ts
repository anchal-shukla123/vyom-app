import { Product } from '@/types/product.types';

const TRY_ON_CATEGORY_KEYWORDS = [
  'accessor',
  'anklet',
  'apparel',
  'bag',
  'bangle',
  'belt',
  'blouse',
  'blazer',
  'bracelet',
  'cap',
  'chain',
  'cloth',
  'coat',
  'dress',
  'dupatta',
  'earring',
  'ethnic',
  'fashion',
  'footwear',
  'gown',
  'glasses',
  'handbag',
  'hat',
  'hoodie',
  'jacket',
  'jean',
  'jewellery',
  'jewelry',
  'kurta',
  'lehenga',
  'legging',
  'necklace',
  'pant',
  'pendant',
  'purse',
  'ring',
  'salwar',
  'sari',
  'saree',
  'scarf',
  'shirt',
  'shorts',
  'shoe',
  'skirt',
  'sneaker',
  'spectacle',
  'sunglass',
  'suit',
  'sweater',
  'sweatshirt',
  'attire',
  'bridal',
  'garment',
  'kurti',
  'lehnga',
  'outfit',
  'top',
  'trouser',
  'tshirt',
  't-shirt',
  'wallet',
  'watch',
  'wear',
];

const TRY_ON_EXCLUDED_KEYWORDS = [
  'book',
  'bottle',
  'charger',
  'cleaner',
  'cream',
  'bowl',
  'ceramic',
  'crockery',
  'cup',
  'decor',
  'detergent',
  'electronics',
  'food',
  'furniture',
  'gadget',
  'grocery',
  'home',
  'laptop',
  'makeup',
  'mobile',
  'mug',
  'notebook',
  'pen',
  'plate',
  'phone',
  'soap',
  'stationery',
  'utensil',
  'vase',
  'whitener',
];

const normalizeSearchText = (...values: unknown[]) => values
  .flatMap((value) => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    if (typeof value === 'object') return Object.values(value as Record<string, unknown>);
    return [value];
  })
  .map((value) => String(value || '').trim().toLowerCase())
  .filter(Boolean)
  .join(' ');

export const isTryOnEligibleProduct = (
  product: Pick<Product, 'brand' | 'category' | 'company' | 'highlights' | 'images' | 'name' | 'seller' | 'try_on_enabled'>,
) => {
  const searchableText = normalizeSearchText(
    product.category,
    product.name,
    product.brand,
    product.company,
    product.highlights,
    product.seller?.category,
    product.seller?.business_name,
    product.seller?.name,
  );
  const hasExcludedMatch = TRY_ON_EXCLUDED_KEYWORDS.some((keyword) => searchableText.includes(keyword));
  if (hasExcludedMatch) return false;

  return TRY_ON_CATEGORY_KEYWORDS.some((keyword) => searchableText.includes(keyword));
};
