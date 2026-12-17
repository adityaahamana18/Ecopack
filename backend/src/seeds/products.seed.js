import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import Product from '../models/Product.js';

const demonstrationProducts = [
  {
    name: 'Kraft Meal Box - Medium',
    slug: 'kraft-meal-box-medium',
    description: 'Demonstration listing. Illustrative details, price, and stock require supplier verification.',
    category: 'Food Boxes',
    price: 6.5,
    minimumOrderQuantity: 100,
    availableStock: 5000,
    material: 'Kraft paperboard; coating specification unverified',
    dimensions: 'Approx. 700 ml capacity',
    foodSuitability: [
      'Rice meals and dry snacks; verify grease and moisture resistance for the intended menu.',
    ],
    features: ['Fold-top design', 'Demonstration price and stock only'],
    image: '',
    isActive: true,
    isDemoData: true,
  },
  {
    name: 'Kraft Snack Box - Small',
    slug: 'kraft-snack-box-small',
    description: 'Demonstration listing. Illustrative details, price, and stock require supplier verification.',
    category: 'Food Boxes',
    price: 4.25,
    minimumOrderQuantity: 100,
    availableStock: 8000,
    material: 'Kraft paperboard; coating specification unverified',
    dimensions: 'Approx. 450 ml capacity',
    foodSuitability: [
      'Dry snacks and bakery items; test fit and grease performance with the supplier.',
    ],
    features: ['Compact format', 'Demonstration price and stock only'],
    image: '',
    isActive: true,
    isDemoData: true,
  },
  {
    name: 'Paper Soup Cup - 350 ml',
    slug: 'paper-soup-cup-350ml',
    description: 'Demonstration listing. Lining, leak performance, price, and stock are unverified.',
    category: 'Cups & Containers',
    price: 5.75,
    minimumOrderQuantity: 100,
    availableStock: 3000,
    material: 'Paperboard; lining specification unverified',
    dimensions: '350 ml capacity',
    foodSuitability: [
      'Soups and liquids only after supplier confirmation of lining, heat tolerance, and leak performance.',
    ],
    features: ['Illustrative capacity only', 'Demonstration price and stock only'],
    image: '',
    isActive: true,
    isDemoData: true,
  },
  {
    name: 'Kraft Paper Carry Bag - Medium',
    slug: 'kraft-paper-carry-bag-medium',
    description: 'Demonstration listing. Illustrative dimensions, price, and stock require supplier verification.',
    category: 'Paper Bags',
    price: 3.8,
    minimumOrderQuantity: 100,
    availableStock: 6000,
    material: 'Kraft paper; grade and handle specification unverified',
    dimensions: 'Approx. 250 x 300 mm',
    foodSuitability: [
      'Secondary carry packaging; confirm load capacity and suitability for the packaged food.',
    ],
    features: ['Flat-handle format shown for reference', 'Demonstration price and stock only'],
    image: '',
    isActive: true,
    isDemoData: true,
  },
  {
    name: 'Paper Wrap Sheet',
    slug: 'paper-wrap-sheet',
    description: 'Demonstration listing only. Grease resistance is not verified; confirm material performance before use.',
    category: 'Wrapping Paper',
    price: 1.4,
    minimumOrderQuantity: 500,
    availableStock: 12000,
    material: 'Paper; treatment and coating specification unverified',
    dimensions: 'Approx. 250 x 300 mm sheet',
    foodSuitability: [
      'Sandwiches and bakery items only after supplier confirmation and physical grease testing.',
    ],
    features: ['Sheet format', 'Demonstration price and stock only'],
    image: '',
    isActive: true,
    isDemoData: true,
  },
  {
    name: 'Paper Food Bowl - 750 ml',
    slug: 'paper-food-bowl-750ml',
    description: 'Demonstration listing. Lining, lid compatibility, price, and stock are unverified.',
    category: 'Bowls',
    price: 6.25,
    minimumOrderQuantity: 100,
    availableStock: 4000,
    material: 'Paperboard; lining specification unverified',
    dimensions: '750 ml capacity',
    foodSuitability: [
      'Salads and dry meals; verify lining and leak performance before use with wet or hot food.',
    ],
    features: ['Illustrative capacity only', 'Demonstration price and stock only'],
    image: '',
    isActive: true,
    isDemoData: true,
  },
];

async function seedProducts() {
  await connectDatabase(process.env.DATABASE_PATH?.trim() || './data/ecopack.sqlite');

  const result = await Product.bulkWrite(
    demonstrationProducts.map((product) => ({
      updateOne: {
        filter: { slug: product.slug },
        update: { $setOnInsert: product },
        upsert: true,
      },
    })),
  );

  console.info(
    `Product demo seed complete: ${result.upsertedCount} inserted; existing slugs were left unchanged.`,
  );
}

async function runSeed() {
  try {
    await seedProducts();
  } catch (error) {
    console.error(`Product demo seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    try {
      await disconnectDatabase();
    } catch (error) {
      console.error(`Failed to close SQLite after seeding: ${error.message}`);
      process.exitCode = 1;
    }
  }
}

runSeed();
