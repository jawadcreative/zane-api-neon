import { prisma } from '../db.js'

async function main() {
  const res = await fetch('https://dummyjson.com/products?limit=0')
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`)
  const { products } = await res.json()

  await prisma.product.deleteMany()

  for (const p of products) {

    const categoryName = p.category
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')

    await prisma.product.create({
      data: {
        title: p.title,
        description: p.description,
        price: p.price,
        discountPercentage: p.discountPercentage,
        rating: p.rating,
        stock: p.stock,
        thumbnail: p.thumbnail,
        images: p.images,
        category: {
          connectOrCreate: {
            where: { slug: p.category },
            create: { name: categoryName, slug: p.category },
          },
        },
      },
    })
  }

  console.log(`Seeded ${await prisma.product.count()} products in ${await prisma.category.count()} categories`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
