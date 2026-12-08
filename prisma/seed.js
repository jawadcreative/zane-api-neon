import { prisma } from '../db.js'

async function main() {
  const apiUrl = [process.env.API_URL, process.env.NEXT_PUBLIC_API_URL]
    .map((value) => value?.trim())
    .find(Boolean)
    ?.replace(/\/+$/, '')
  if (!apiUrl) throw new Error('Set API_URL to the zane-api base URL before seeding')

  const firstResponse = await fetch(`${apiUrl}/products?page=1&limit=50`)
  if (!firstResponse.ok) throw new Error(`zane-api fetch failed: ${firstResponse.status}`)
  const firstPage = await firstResponse.json()
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, (firstPage.totalPages ?? 1) - 1) }, async (_, index) => {
      const response = await fetch(`${apiUrl}/products?page=${index + 2}&limit=50`)
      if (!response.ok) throw new Error(`zane-api fetch failed: ${response.status}`)
      const payload = await response.json()
      return payload.data ?? []
    })
  )
  const products = [...(firstPage.data ?? []), ...remainingPages.flat()]
  if (!products.length) throw new Error('zane-api returned no products; existing data was left untouched')

  await prisma.product.deleteMany()

  for (const p of products) {

    const categorySlug = typeof p.category === 'string' ? p.category : p.category?.slug
    if (!categorySlug) throw new Error(`Product ${p.id} has no category slug`)
    const categoryName = (typeof p.category === 'string' ? p.category : p.category.name)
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
            where: { slug: categorySlug },
            create: { name: categoryName, slug: categorySlug },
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
