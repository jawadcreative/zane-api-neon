import { prisma } from '../db.js'

const DUMMYJSON_URL = 'https://dummyjson.com/products'
const PAGE_SIZE = 100

async function fetchProducts(skip) {
  const response = await fetch(`${DUMMYJSON_URL}?limit=${PAGE_SIZE}&skip=${skip}`)
  if (!response.ok) throw new Error(`DummyJSON fetch failed: ${response.status}`)

  const payload = await response.json()
  if (!Array.isArray(payload.products)) {
    throw new Error('DummyJSON returned an invalid products response')
  }
  return payload
}

async function main() {
  const firstPage = await fetchProducts(0)
  const total = Number.isInteger(firstPage.total) ? firstPage.total : firstPage.products.length
  const limit = Number.isInteger(firstPage.limit) && firstPage.limit > 0
    ? firstPage.limit
    : PAGE_SIZE
  const remainingPages = await Promise.all(
    Array.from({ length: Math.ceil(total / limit) - 1 }, (_, index) =>
      fetchProducts((index + 1) * limit)
    )
  )
  const products = [firstPage, ...remainingPages].flatMap((page) => page.products)
  const preparedProducts = products.map((product) => {
    if (typeof product.category !== 'string' || !product.category.trim()) {
      throw new Error(`Product ${product.id} has no category`)
    }

    const categorySlug = product.category.trim()
    const categoryName = categorySlug
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')

    return { product, categorySlug, categoryName }
  })
  if (!preparedProducts.length) {
    throw new Error('DummyJSON returned no products; existing data was left untouched')
  }

  const existingProducts = await prisma.product.count()
  if (existingProducts > 0) {
    throw new Error(
      `Database already contains ${existingProducts} products; run this seed only against a fresh database`
    )
  }

  for (const { product: p, categorySlug, categoryName } of preparedProducts) {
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
