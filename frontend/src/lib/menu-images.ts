import beverageImg from '@/assets/static/images/beverage.webp';
import foodImg from '@/assets/static/images/food.webp';
import snacksImg from '@/assets/static/images/snacks.webp';
import dessertsImg from '@/assets/static/images/desserts.webp';

const CATEGORY_FALLBACK: Record<string, string> = {
  Kopi: beverageImg,
  'Non-Kopi': beverageImg,
  'Minuman Dingin': beverageImg,
  'Makanan Berat': foodImg,
  Snack: snacksImg,
  Dessert: dessertsImg,
};

export function getMenuImage(menu: {
  image?: string | null;
  category: { name: string };
}): string | undefined {
  return menu.image ?? CATEGORY_FALLBACK[menu.category.name];
}
