import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const categories = [
  { name: "Peralatan Rumah", slug: "peralatan-rumah" },
  { name: "Pakaian", slug: "pakaian" },
  { name: "Tas", slug: "tas" },
  { name: "Sepatu", slug: "sepatu" },
  { name: "Alat Tulis", slug: "alat-tulis" },
  { name: "Gaya Hidup", slug: "gaya-hidup" },
];

const products = [
  {
    slug: "mug-stoneware",
    name: "Mug Stoneware Matte",
    category: "peralatan-rumah",
    description:
      "Mug stoneware buatan tangan dengan lapisan matte lembut. Tahan microwave dan mesin cuci piring, kapasitas 350 ml.",
    price: 185000,
    comparePrice: 220000,
    variantLabel: "Warna",
    isActive: true,
    createdAt: "2026-12-03",
    variants: [
      { name: "Off-White", stock: 20 },
      { name: "Sand", stock: 12 },
      { name: "Charcoal", stock: 10 },
    ],
  },
  {
    slug: "kemeja-linen",
    name: "Kemeja Linen Oversized",
    category: "pakaian",
    description:
      "Kemeja linen 100% dengan potongan oversized, jahitan rapi, dan kancing kayu alami. Nyaman untuk iklim tropis.",
    price: 429000,
    variantLabel: "Ukuran / Warna",
    isActive: true,
    createdAt: "2026-12-10",
    variants: [
      { name: "S / Sand", stock: 2 },
      { name: "S / Putih", stock: 1 },
      { name: "S / Olive", stock: 1 },
      { name: "M / Sand", stock: 2 },
      { name: "M / Putih", stock: 2 },
      { name: "M / Olive", stock: 2 },
      { name: "L / Sand", stock: 2 },
      { name: "L / Putih", stock: 2 },
      { name: "L / Olive", stock: 1 },
      { name: "XL / Sand", stock: 1 },
      { name: "XL / Putih", stock: 1 },
      { name: "XL / Olive", stock: 1 },
    ],
  },
  {
    slug: "tote-kanvas",
    name: "Tote Bag Kanvas Tebal",
    category: "tas",
    description:
      "Tote bag kanvas 16 oz dengan jahitan ganda pada tali. Muat laptop 14 inci dan belanja harian.",
    price: 159000,
    variantLabel: "Warna",
    isActive: true,
    createdAt: "2026-11-24",
    variants: [
      { name: "Natural", stock: 4 },
      { name: "Hitam", stock: 3 },
    ],
  },
  {
    slug: "lampu-meja",
    name: "Lampu Meja Minimal",
    category: "peralatan-rumah",
    description:
      "Lampu meja LED dengan lengan yang dapat diatur, tiga tingkat kecerahan, dan konsumsi daya rendah.",
    price: 649000,
    variantLabel: "Warna",
    isActive: true,
    createdAt: "2026-12-16",
    variants: [
      { name: "Hitam", stock: 12 },
      { name: "Putih", stock: 11 },
    ],
  },
  {
    slug: "sneakers-kulit",
    name: "Sneakers Kulit Putih",
    category: "sepatu",
    description:
      "Sneakers kulit sapi full-grain dengan sol karet ringan. Desain bersih tanpa logo, cocok untuk harian.",
    price: 899000,
    comparePrice: 1050000,
    variantLabel: "Ukuran",
    isActive: true,
    createdAt: "2026-12-20",
    variants: [
      { name: "39", stock: 0 },
      { name: "40", stock: 1 },
      { name: "41", stock: 2 },
      { name: "42", stock: 0 },
      { name: "43", stock: 0 },
    ],
  },
  {
    slug: "buku-catatan",
    name: "Buku Catatan Hardcover",
    category: "alat-tulis",
    description:
      "Buku catatan A5 hardcover, 192 halaman kertas 100 gsm bebas tembus tinta, dengan pita pembatas.",
    price: 99000,
    variantLabel: "Warna",
    isActive: true,
    createdAt: "2026-11-15",
    variants: [
      { name: "Olive", stock: 60 },
      { name: "Abu", stock: 50 },
      { name: "Hitam", stock: 46 },
    ],
  },
  {
    slug: "botol-stainless",
    name: "Botol Stainless 750 ml",
    category: "gaya-hidup",
    description:
      "Botol vakum dua dinding, menjaga suhu dingin 24 jam dan panas 12 jam. Bebas BPA, mulut lebar.",
    price: 249000,
    variantLabel: "Warna",
    isActive: false,
    createdAt: "2026-11-02",
    variants: [
      { name: "Silver", stock: 0 },
      { name: "Hitam", stock: 0 },
    ],
  },
];

async function main() {
  await Promise.all(
    categories.map((category) =>
      prisma.category.upsert({
        where: { slug: category.slug },
        update: { name: category.name },
        create: category,
      }),
    ),
  );

  await Promise.all(
    products.map(async ({ category, variants, createdAt, ...fields }) => {
      const data = {
        ...fields,
        createdAt: new Date(createdAt),
        category: { connect: { slug: category } },
      };
      const product = await prisma.product.upsert({
        where: { slug: fields.slug },
        update: data,
        create: data,
      });

      await Promise.all(
        variants.map((variant, position) =>
          prisma.productVariant.upsert({
            where: { productId_name: { productId: product.id, name: variant.name } },
            update: { stock: variant.stock, position },
            create: { ...variant, position, productId: product.id },
          }),
        ),
      );
    }),
  );

  console.log("Produk:", await prisma.product.count());
  console.log("Varian:", await prisma.productVariant.count());
}

try {
  await main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
