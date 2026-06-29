import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ─── Users ────────────────────────────────────────────────────────────────────
const USERS = [
  { name: 'Owner Utama', phone: '08100000001', username: 'owner', password: 'owner123', role: 'OWNER' as const },
  { name: 'Kasir Satu',  phone: '08100000002', username: 'kasir1', password: 'kasir123', role: 'KASIR' as const },
];

// ─── Menus per category ───────────────────────────────────────────────────────
// variants: null = tidak ada pilihan ukuran, array = pilihan Regular/Large dll.
type MenuDef = {
  name: string;
  description: string;
  basePrice: number;
  variants?: { name: string; price: number }[];
};

const MENU_DATA: Record<string, MenuDef[]> = {
  Kopi: [
    {
      name: 'Espresso',
      description: 'Shot espresso murni yang bold dan intens, cocok untuk pecinta kopi tulen.',
      basePrice: 20000,
      variants: [{ name: 'Single', price: 20000 }, { name: 'Double', price: 28000 }],
    },
    {
      name: 'Americano',
      description: 'Espresso yang diencerkan dengan air panas, menghasilkan rasa kopi yang ringan namun tetap kuat.',
      basePrice: 22000,
      variants: [{ name: 'Regular', price: 22000 }, { name: 'Large', price: 27000 }],
    },
    {
      name: 'Cappuccino',
      description: 'Perpaduan sempurna espresso, susu panas, dan foam susu tebal yang lembut.',
      basePrice: 28000,
      variants: [{ name: 'Regular', price: 28000 }, { name: 'Large', price: 33000 }],
    },
    {
      name: 'Cafe Latte',
      description: 'Espresso lembut dengan banyak susu panas dan sedikit foam, tekstur creamy dan mild.',
      basePrice: 30000,
      variants: [{ name: 'Regular', price: 30000 }, { name: 'Large', price: 35000 }],
    },
    {
      name: 'Flat White',
      description: 'Ristretto dengan susu microfoam yang halus, lebih kuat dari latte namun tetap smooth.',
      basePrice: 32000,
    },
    {
      name: 'Cold Brew',
      description: 'Kopi yang diseduh dingin selama 12 jam, menghasilkan rasa yang smooth dan less acidic.',
      basePrice: 30000,
      variants: [{ name: 'Regular', price: 30000 }, { name: 'Large', price: 35000 }],
    },
    {
      name: 'Affogato',
      description: 'Shot espresso panas dituang di atas satu scoop es krim vanilla, perpaduan hangat dan dingin yang sempurna.',
      basePrice: 38000,
    },
    {
      name: 'Vietnamese Coffee',
      description: 'Kopi robusta kental dengan susu kental manis, tersedia panas atau dingin.',
      basePrice: 25000,
      variants: [{ name: 'Panas', price: 25000 }, { name: 'Dingin', price: 28000 }],
    },
  ],

  'Non-Kopi': [
    {
      name: 'Matcha Latte',
      description: 'Bubuk matcha Jepang premium dicampur susu panas yang creamy, sedikit pahit dan harum.',
      basePrice: 32000,
      variants: [{ name: 'Regular', price: 32000 }, { name: 'Large', price: 37000 }],
    },
    {
      name: 'Taro Latte',
      description: 'Minuman dengan rasa talas ungu yang manis dan creamy, favorit anak muda.',
      basePrice: 32000,
      variants: [{ name: 'Regular', price: 32000 }, { name: 'Large', price: 37000 }],
    },
    {
      name: 'Hazelnut Latte',
      description: 'Susu panas dengan sirup hazelnut yang kaya rasa, manis dan beraroma kacang.',
      basePrice: 33000,
      variants: [{ name: 'Regular', price: 33000 }, { name: 'Large', price: 38000 }],
    },
    {
      name: 'Chocolate Latte',
      description: 'Coklat premium yang dilarutkan dengan susu panas, kaya rasa dan menghangatkan.',
      basePrice: 30000,
      variants: [{ name: 'Regular', price: 30000 }, { name: 'Large', price: 35000 }],
    },
    {
      name: 'Vanilla Latte',
      description: 'Susu panas dengan ekstrak vanilla asli, manis lembut dan menenangkan.',
      basePrice: 30000,
      variants: [{ name: 'Regular', price: 30000 }, { name: 'Large', price: 35000 }],
    },
    {
      name: 'Chamomile Tea',
      description: 'Teh chamomile yang menenangkan, cocok untuk relaksasi di sore hari.',
      basePrice: 22000,
    },
  ],

  'Minuman Dingin': [
    {
      name: 'Lemon Tea',
      description: 'Teh hitam segar dengan perasan lemon asli dan sedikit gula, menyegarkan di segala suasana.',
      basePrice: 22000,
      variants: [{ name: 'Regular', price: 22000 }, { name: 'Large', price: 27000 }],
    },
    {
      name: 'Thai Tea',
      description: 'Teh merah Thailand khas dengan susu kental manis dan es, manis dan segar.',
      basePrice: 25000,
      variants: [{ name: 'Regular', price: 25000 }, { name: 'Large', price: 30000 }],
    },
    {
      name: 'Strawberry Smoothie',
      description: 'Blend stroberi segar dengan yogurt dan madu, thick dan menyegarkan.',
      basePrice: 35000,
    },
    {
      name: 'Mango Lassi',
      description: 'Minuman India klasik dengan mangga harum, yogurt, dan sedikit kapulaga.',
      basePrice: 33000,
    },
    {
      name: 'Sparkling Lemon',
      description: 'Air sparkling dengan perasan lemon segar dan daun mint, sangat menyegarkan.',
      basePrice: 25000,
    },
    {
      name: 'Brown Sugar Milk Tea',
      description: 'Teh susu dengan gula aren karamel yang kaya, tampilan lapisan yang cantik.',
      basePrice: 28000,
      variants: [{ name: 'Regular', price: 28000 }, { name: 'Large', price: 33000 }],
    },
    {
      name: 'Matcha Frappe',
      description: 'Blended matcha dengan es dan susu, lebih kental dan menyegarkan dari latte.',
      basePrice: 38000,
    },
  ],

  'Makanan Berat': [
    {
      name: 'Nasi Goreng Spesial',
      description: 'Nasi goreng dengan telur, ayam suwir, udang, dan sayuran segar. Disajikan dengan kerupuk dan acar.',
      basePrice: 35000,
    },
    {
      name: 'Mie Goreng Jawa',
      description: 'Mie goreng tradisional Jawa dengan bumbu khas, telur, sayuran, dan pilihan topping ayam atau udang.',
      basePrice: 32000,
    },
    {
      name: 'Chicken Sandwich',
      description: 'Roti brioche toasted dengan ayam crispy, selada, tomat, dan saus coleslaw homemade.',
      basePrice: 42000,
    },
    {
      name: 'Pasta Carbonara',
      description: 'Pasta spaghetti dengan saus krim, bacon crispy, parmesan, dan kuning telur. Italian classic.',
      basePrice: 48000,
    },
    {
      name: 'Rice Bowl Ayam Teriyaki',
      description: 'Nasi putih dengan potongan ayam teriyaki glazed, edamame, dan salad sesame.',
      basePrice: 40000,
    },
    {
      name: 'Beef Burger',
      description: 'Beef patty homemade 100gr dengan keju cheddar, lettuce, tomat, dan saus spesial dalam brioche bun.',
      basePrice: 55000,
    },
    {
      name: 'Club Sandwich',
      description: 'Triple-layer sandwich dengan ayam panggang, bacon, telur, selada, dan tomat. Disajikan dengan fries.',
      basePrice: 45000,
    },
  ],

  Snack: [
    {
      name: 'French Fries',
      description: 'Kentang goreng crispy dengan bumbu garam dan lada, disajikan dengan saus tomat dan mayo.',
      basePrice: 22000,
      variants: [{ name: 'Regular', price: 22000 }, { name: 'Large', price: 30000 }],
    },
    {
      name: 'Chicken Wings',
      description: 'Sayap ayam crispy dengan pilihan saus buffalo, BBQ, atau original. 6 pcs per porsi.',
      basePrice: 38000,
    },
    {
      name: 'Onion Ring',
      description: 'Bawang bombay berlapis tepung crispy, disajikan dengan saus ranch homemade.',
      basePrice: 25000,
    },
    {
      name: 'Nachos Cheese',
      description: 'Tortilla chip renyah dengan melted cheese sauce, salsa, sour cream, dan jalapeno.',
      basePrice: 32000,
    },
    {
      name: 'Mozzarella Sticks',
      description: 'Keju mozzarella premium dilapisi tepung crispy, meleleh di dalam saat dipotong.',
      basePrice: 35000,
    },
    {
      name: 'Roti Bakar',
      description: 'Roti bakar tebal dengan pilihan topping: coklat keju, strawberry, atau peanut butter.',
      basePrice: 20000,
      variants: [{ name: 'Coklat Keju', price: 20000 }, { name: 'Strawberry', price: 22000 }],
    },
    {
      name: 'Dimsum Basket',
      description: 'Campuran dimsum (siomai, hakau, cakwe) kukus, 8 pcs dengan saus kecap dan cabai.',
      basePrice: 35000,
    },
  ],

  Dessert: [
    {
      name: 'Cheesecake Slice',
      description: 'New York-style cheesecake dengan graham cracker crust, creamy dan tidak terlalu manis.',
      basePrice: 38000,
    },
    {
      name: 'Tiramisu',
      description: 'Tiramisu klasik Italia dengan ladyfinger, mascarpone, espresso, dan taburan cocoa premium.',
      basePrice: 40000,
    },
    {
      name: 'Ice Cream',
      description: 'Es krim premium dengan pilihan rasa vanilla, coklat, atau stroberi.',
      basePrice: 25000,
      variants: [{ name: '1 Scoop', price: 25000 }, { name: '2 Scoop', price: 38000 }],
    },
    {
      name: 'Pancake Stack',
      description: 'Tiga lembar pancake fluffy dengan butter, maple syrup, dan buah segar.',
      basePrice: 32000,
    },
    {
      name: 'Lava Cake',
      description: 'Kue coklat hangat dengan isian coklat cair yang meleleh, disajikan dengan es krim vanilla.',
      basePrice: 42000,
    },
    {
      name: 'Creme Brulee',
      description: 'Custard vanilla Perancis dengan lapisan karamel crispy di atasnya. Elegan dan mewah.',
      basePrice: 45000,
    },
  ],
};

// ─── Ingredients + Stock ──────────────────────────────────────────────────────
const INGREDIENTS = [
  { name: 'Biji Kopi Arabika',   unit: 'kg',   quantity: 5,   minQuantity: 1 },
  { name: 'Biji Kopi Robusta',   unit: 'kg',   quantity: 3,   minQuantity: 0.5 },
  { name: 'Susu Full Cream',     unit: 'liter', quantity: 10,  minQuantity: 2 },
  { name: 'Susu Oat',            unit: 'liter', quantity: 4,   minQuantity: 1 },
  { name: 'Susu Kental Manis',   unit: 'kaleng', quantity: 12, minQuantity: 3 },
  { name: 'Bubuk Matcha',        unit: 'kg',   quantity: 1.5, minQuantity: 0.3 },
  { name: 'Pasta Taro',          unit: 'kg',   quantity: 2,   minQuantity: 0.5 },
  { name: 'Sirup Hazelnut',      unit: 'botol', quantity: 3,  minQuantity: 1 },
  { name: 'Sirup Vanilla',       unit: 'botol', quantity: 3,  minQuantity: 1 },
  { name: 'Sirup Caramel',       unit: 'botol', quantity: 2,  minQuantity: 1 },
  { name: 'Coklat Bubuk',        unit: 'kg',   quantity: 2,   minQuantity: 0.5 },
  { name: 'Dark Chocolate',      unit: 'kg',   quantity: 1,   minQuantity: 0.2 },
  { name: 'Gula Pasir',          unit: 'kg',   quantity: 5,   minQuantity: 1 },
  { name: 'Gula Aren',           unit: 'kg',   quantity: 2,   minQuantity: 0.5 },
  { name: 'Es Batu',             unit: 'kg',   quantity: 20,  minQuantity: 5 },
  { name: 'Teh Hitam',           unit: 'kg',   quantity: 1,   minQuantity: 0.2 },
  { name: 'Teh Chamomile',       unit: 'kg',   quantity: 0.5, minQuantity: 0.1 },
  { name: 'Lemon',               unit: 'buah', quantity: 30,  minQuantity: 10 },
  { name: 'Stroberi',            unit: 'kg',   quantity: 2,   minQuantity: 0.5 },
  { name: 'Mangga',              unit: 'kg',   quantity: 3,   minQuantity: 0.5 },
  { name: 'Tepung Terigu',       unit: 'kg',   quantity: 5,   minQuantity: 1 },
  { name: 'Minyak Goreng',       unit: 'liter', quantity: 4,  minQuantity: 1 },
  { name: 'Telur Ayam',          unit: 'butir', quantity: 60, minQuantity: 20 },
  { name: 'Ayam',                unit: 'kg',   quantity: 5,   minQuantity: 1 },
  { name: 'Daging Sapi',         unit: 'kg',   quantity: 3,   minQuantity: 0.5 },
  { name: 'Nasi Putih',          unit: 'kg',   quantity: 8,   minQuantity: 2 },
  { name: 'Mie Telur',           unit: 'kg',   quantity: 3,   minQuantity: 0.5 },
  { name: 'Kentang',             unit: 'kg',   quantity: 5,   minQuantity: 1 },
  { name: 'Keju Cheddar',        unit: 'kg',   quantity: 1.5, minQuantity: 0.3 },
  { name: 'Keju Mozzarella',     unit: 'kg',   quantity: 1,   minQuantity: 0.3 },
  { name: 'Pasta Spaghetti',     unit: 'kg',   quantity: 2,   minQuantity: 0.5 },
  { name: 'Krim Masak',          unit: 'liter', quantity: 2,  minQuantity: 0.5 },
  { name: 'Roti Brioche',        unit: 'buah', quantity: 20,  minQuantity: 5 },
  { name: 'Yogurt',              unit: 'kg',   quantity: 2,   minQuantity: 0.5 },
];

// ─── Tables ───────────────────────────────────────────────────────────────────
const TABLE_COUNT = 10;

// ─── Promos ───────────────────────────────────────────────────────────────────
// Digunakan setelah categories & menus ter-seed agar bisa pakai ID-nya.
type PromoDef = {
  name: string;
  description: string;
  code?: string;
  type: 'PERCENTAGE' | 'FIXED_AMOUNT';
  value: number;
  minOrder?: number;
  maxDiscount?: number;
  scope: 'ALL' | 'CATEGORY' | 'MENU';
  categoryName?: string;    // lookup by name → categoryId
  menuName?: string;        // lookup by name → menuId
  nameStartsWith?: string;
  dayOfWeek?: string;       // "0,1,2..." (0=Minggu)
  timeStart?: string;
  timeEnd?: string;
  startDate: Date;
  endDate: Date;
  usageLimit?: number;
  perCustomerLimit?: number;
  isActive: boolean;
};

const START = new Date('2026-06-01T00:00:00Z');
const END   = new Date('2026-12-31T23:59:59Z');

const PROMOS: PromoDef[] = [
  // 1. Auto-apply: diskon jam makan siang untuk semua menu
  {
    name: 'Happy Hour Siang',
    description: 'Diskon 15% untuk semua menu setiap hari pukul 11.00–14.00. Langsung diterapkan tanpa kode!',
    type: 'PERCENTAGE',
    value: 15,
    maxDiscount: 30000,
    scope: 'ALL',
    timeStart: '11:00',
    timeEnd: '14:00',
    startDate: START,
    endDate: END,
    isActive: true,
  },

  // 2. Kode promo: diskon nominal untuk order di atas minimum
  {
    name: 'Hemat 15 Ribu',
    description: 'Masukkan kode HEMAT15K dan dapatkan potongan Rp 15.000 untuk transaksi minimal Rp 75.000.',
    code: 'HEMAT15K',
    type: 'FIXED_AMOUNT',
    value: 15000,
    minOrder: 75000,
    scope: 'ALL',
    startDate: START,
    endDate: END,
    usageLimit: 200,
    perCustomerLimit: 1,
    isActive: true,
  },

  // 3. Kode promo: diskon khusus kategori Kopi
  {
    name: 'Diskon Kopi 10%',
    description: 'Gunakan kode KOPI10 untuk diskon 10% semua menu kategori Kopi. Maks. potongan Rp 20.000.',
    code: 'KOPI10',
    type: 'PERCENTAGE',
    value: 10,
    maxDiscount: 20000,
    scope: 'CATEGORY',
    categoryName: 'Kopi',
    startDate: START,
    endDate: END,
    usageLimit: 500,
    isActive: true,
  },

  // 4. Auto-apply: diskon akhir pekan (Sabtu & Minggu)
  {
    name: 'Weekend Vibes',
    description: 'Nikmati diskon 20% setiap akhir pekan (Sabtu & Minggu). Berlaku untuk semua menu!',
    type: 'PERCENTAGE',
    value: 20,
    maxDiscount: 50000,
    scope: 'ALL',
    dayOfWeek: '0,6',  // 0=Minggu, 6=Sabtu
    startDate: START,
    endDate: END,
    isActive: true,
  },

  // 5. Auto-apply: diskon kategori Dessert jam sore
  {
    name: 'Sweet Hour',
    description: 'Diskon 10% untuk semua menu Dessert, setiap hari pukul 15.00–18.00. Tanpa kode!',
    type: 'PERCENTAGE',
    value: 10,
    scope: 'CATEGORY',
    categoryName: 'Dessert',
    timeStart: '15:00',
    timeEnd: '18:00',
    startDate: START,
    endDate: END,
    isActive: true,
  },

  // 6. Auto-apply: khusus pelanggan nama berawalan A atau B
  {
    name: 'Promo Member A–B',
    description: 'Diskon 5% eksklusif untuk pelanggan dengan nama berawalan huruf A atau B.',
    type: 'PERCENTAGE',
    value: 5,
    scope: 'ALL',
    nameStartsWith: 'A,B',
    startDate: START,
    endDate: END,
    perCustomerLimit: 3,
    isActive: true,
  },

  // 7. Auto-apply: diskon khusus menu Affogato
  {
    name: 'Special Affogato',
    description: 'Hemat Rp 5.000 setiap memesan Affogato. Promo terbatas!',
    type: 'FIXED_AMOUNT',
    value: 5000,
    scope: 'MENU',
    menuName: 'Affogato',
    startDate: START,
    endDate: END,
    usageLimit: 100,
    isActive: true,
  },
];

async function main() {
  // Users
  console.log('\n👤 Seeding users...');
  for (const u of USERS) {
    const hashed = await bcrypt.hash(u.password, 10);
    await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: { name: u.name, phone: u.phone, username: u.username, password: hashed, role: u.role, isActive: true },
    });
    console.log(`  ✓ ${u.role}: ${u.username} / ${u.password}`);
  }

  // Categories
  console.log('\n🏷️  Seeding categories...');
  const categoryMap = new Map<string, string>();
  for (const name of Object.keys(MENU_DATA)) {
    const cat = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    categoryMap.set(name, cat.id);
    console.log(`  ✓ ${name}`);
  }

  // Menus + Variants
  console.log('\n🍽️  Seeding menus...');
  for (const [catName, menus] of Object.entries(MENU_DATA)) {
    const categoryId = categoryMap.get(catName)!;
    for (const m of menus) {
      const existing = await prisma.menu.findFirst({ where: { name: m.name, categoryId } });
      const menu = existing
        ? await prisma.menu.update({
            where: { id: existing.id },
            data: { description: m.description, basePrice: m.basePrice, isAvailable: true, image: null },
          })
        : await prisma.menu.create({
            data: { name: m.name, description: m.description, basePrice: m.basePrice, categoryId, isAvailable: true },
          });

      if (m.variants) {
        for (const v of m.variants) {
          await prisma.menuVariant.upsert({
            where: { menuId_name: { menuId: menu.id, name: v.name } },
            update: { price: v.price, isActive: true },
            create: { menuId: menu.id, name: v.name, price: v.price, isActive: true },
          });
        }
      }
      console.log(`  ✓ [${catName}] ${m.name}${m.variants ? ` (${m.variants.length} varian)` : ''}`);
    }
  }

  // Tables
  console.log('\n🪑 Seeding tables...');
  for (let n = 1; n <= TABLE_COUNT; n++) {
    await prisma.table.upsert({
      where: { number: n },
      update: {},
      create: { number: n, status: 'TERSEDIA' },
    });
  }
  console.log(`  ✓ ${TABLE_COUNT} meja (1–${TABLE_COUNT})`);

  // Ingredients + Stock
  console.log('\n📦 Seeding ingredients & stock...');
  for (const ing of INGREDIENTS) {
    const ingredient = await prisma.ingredient.upsert({
      where: { name: ing.name },
      update: { unit: ing.unit },
      create: { name: ing.name, unit: ing.unit },
    });

    const status =
      ing.quantity <= 0 ? 'HABIS' :
      ing.quantity <= ing.minQuantity ? 'MENIPIS' :
      'TERSEDIA';

    const existing = await prisma.stock.findUnique({ where: { ingredientId: ingredient.id } });
    if (existing) {
      await prisma.stock.update({
        where: { ingredientId: ingredient.id },
        data: { quantity: ing.quantity, minQuantity: ing.minQuantity, status },
      });
    } else {
      await prisma.stock.create({
        data: { ingredientId: ingredient.id, quantity: ing.quantity, minQuantity: ing.minQuantity, status },
      });
    }
    console.log(`  ✓ ${ing.name}: ${ing.quantity} ${ing.unit} (min: ${ing.minQuantity})`);
  }

  // Promos
  console.log('\n🏷️  Seeding promos...');
  for (const p of PROMOS) {
    const existing = await prisma.promo.findFirst({ where: { name: p.name } });
    if (existing) {
      console.log(`  — skip (sudah ada): ${p.name}`);
      continue;
    }

    let categoryId: string | undefined;
    if (p.categoryName) {
      const cat = await prisma.category.findFirst({ where: { name: p.categoryName } });
      categoryId = cat?.id;
    }

    let menuId: string | undefined;
    if (p.menuName) {
      const menu = await prisma.menu.findFirst({ where: { name: p.menuName } });
      menuId = menu?.id;
    }

    await prisma.promo.create({
      data: {
        name: p.name,
        description: p.description,
        code: p.code,
        type: p.type,
        value: p.value,
        minOrder: p.minOrder,
        maxDiscount: p.maxDiscount,
        scope: p.scope,
        categoryId,
        menuId,
        nameStartsWith: p.nameStartsWith,
        dayOfWeek: p.dayOfWeek,
        timeStart: p.timeStart,
        timeEnd: p.timeEnd,
        startDate: p.startDate,
        endDate: p.endDate,
        usageLimit: p.usageLimit,
        perCustomerLimit: p.perCustomerLimit,
        isActive: p.isActive,
      },
    });

    const tag = p.code ? `[kode: ${p.code}]` : '[otomatis]';
    console.log(`  ✓ ${p.name} ${tag}`);
  }

  const totalMenus = Object.values(MENU_DATA).reduce((s, arr) => s + arr.length, 0);
  console.log(`\n✅ Selesai!`);
  console.log(`   ${USERS.length} users, ${Object.keys(MENU_DATA).length} kategori, ${totalMenus} menu, ${TABLE_COUNT} meja, ${INGREDIENTS.length} bahan, ${PROMOS.length} promo`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
