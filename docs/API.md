# API reference

The API is mounted at `/api`. Unless otherwise stated, request and response bodies use JSON.
Set `Content-Type: application/json` when sending a JSON body.

## Authentication

`POST /api/auth/login` sets an HTTP-only `token` cookie. Send that cookie on later requests,
or provide the same JWT as `Authorization: Bearer <token>`. Login cookies use `SameSite=Lax`
over HTTP and `SameSite=None; Secure` over HTTPS. The token lifetime defaults to seven days.

Endpoints marked **Admin** require an authenticated user whose role is `ADMIN`.

## Error responses

Validation errors return HTTP `400` with `{ "error": "Validation failed", "errors": { ... } }`.
Authentication and authorization middleware return `{ "error": "..." }`. Other API errors
also return `{ "error": "..." }`, except unhandled errors and unknown routes, which use the
common shape `{ "error": { "message": "...", "code": "..." } }`.

| HTTP status | Meaning / common cases |
| --- | --- |
| `400 Bad Request` | Invalid request body, query, or ID parameter |
| `401 Unauthorized` | Missing/invalid/expired session, invalid credentials, or user not found |
| `403 Forbidden` | Authenticated user is not an administrator, or CORS origin is denied |
| `404 Not Found` | Resource/route not found; order ownership failures are also concealed as 404 |
| `409 Conflict` | Registration email already exists, or insufficient inventory |
| `429 Too Many Requests` | More than five login/register attempts in the 15-minute window |
| `500 Internal Server Error` | Unexpected server error |

Unexpected errors use `INTERNAL_SERVER_ERROR`; unknown routes use `NOT_FOUND`. In production,
the message for a `500` is `Internal server error`.

## Authentication endpoints

### Register

`POST /api/auth/register` — **No authentication**

Request body:

```json
{
  "name": "Alex Customer",
  "email": "alex@example.com",
  "password": "StrongPass123"
}
```

Name is trimmed (1–100 characters), email is trimmed/lowercased and must be valid, and
password must contain 8–72 characters.

`201 Created`:

```json
{
  "message": "Registration successful",
  "user": {
    "id": 12,
    "name": "Alex Customer",
    "email": "alex@example.com",
    "role": "USER",
    "createdAt": "2026-12-15T10:00:00.000Z"
  }
}
```

Errors: `400` invalid/missing fields; `409` email already registered; `429` rate limit;
`500` unexpected error.

### Login

`POST /api/auth/login` — **No authentication**

Request body:

```json
{
  "email": "alex@example.com",
  "password": "StrongPass123"
}
```

`200 OK` (also sets the HTTP-only `token` cookie):

```json
{
  "message": "Login successful",
  "user": {
    "id": 12,
    "name": "Alex Customer",
    "email": "alex@example.com",
    "role": "USER"
  }
}
```

Errors: `400` invalid/missing fields; `401` invalid email or password; `429` rate limit;
`500` unexpected error.

### Get current user

`GET /api/auth/me` — **Authentication required**

No request body.

`200 OK`:

```json
{
  "user": {
    "id": 12,
    "name": "Alex Customer",
    "email": "alex@example.com",
    "role": "USER",
    "createdAt": "2026-12-15T10:00:00.000Z"
  }
}
```

Errors: `401` missing/invalid/expired token or user not found; `500` unexpected error.

### Logout

`POST /api/auth/logout` — **No authentication**

No request body. Clears the `token` cookie.

`200 OK`:

```json
{ "message": "Logout successful" }
```

## Product and category endpoints

### List products

`GET /api/products` — **No authentication**

Optional query parameters:

| Parameter | Description |
| --- | --- |
| `q` | Search title and description (maximum 100 characters) |
| `category` | Filter by category slug (maximum 100 characters) |
| `minPrice`, `maxPrice` | Inclusive price bounds; must be non-negative numbers |
| `sort` | `price_asc`, `price_desc`, `name_asc`, `name_desc`, or `rating` |
| `page` | Positive integer; defaults to `1` |
| `limit` | Integer from `1` to `50`; defaults to `12` |

`200 OK`:

```json
{
  "data": [
    {
      "id": 8,
      "title": "Headphone",
      "description": "Compact headphone",
      "price": "599.99",
      "discountPercentage": 10,
      "rating": 4.9,
      "stock": 20,
      "thumbnail": "https://example.com/headphone.jpg",
      "images": ["https://example.com/headphone.jpg"],
      "categoryId": 2,
      "category": { "id": 2, "name": "Accessories", "slug": "accessories" },
      "createdAt": "2026-12-15T10:00:00.000Z",
      "updatedAt": "2026-12-15T10:00:00.000Z"
    }
  ],
  "page": 1,
  "limit": 12,
  "total": 1,
  "totalPages": 1
}
```

Errors: `400` invalid query parameters; `500` unexpected error.

### Get product

`GET /api/products/:id` — **No authentication**

No request body. `id` must be a positive integer.

`200 OK`:

```json
{
  "id": 8,
  "title": "Headphone",
  "description": "Compact headphone",
  "price": "599.99",
  "discountPercentage": 10,
  "rating": 4.9,
  "stock": 20,
  "thumbnail": "https://example.com/headphone.jpg",
  "images": ["https://example.com/headphone.jpg"],
  "categoryId": 2,
  "category": { "id": 2, "name": "Accessories", "slug": "accessories" },
  "createdAt": "2026-12-15T10:00:00.000Z",
  "updatedAt": "2026-12-15T10:00:00.000Z"
}
```

Errors: `400` malformed ID; `404` product not found; `500` unexpected error.

### List categories

`GET /api/categories` — **No authentication**

No request body.

`200 OK`:

```json
[
  {
    "id": 2,
    "name": "Accessories",
    "slug": "accessories",
    "_count": { "products": 3 }
  }
]
```

Errors: `500` unexpected error.

### Create product

`POST /api/products` — **Admin**

Request body (provide either `categoryId` or the `category` object):

```json
{
  "title": "Headphone",
  "description": "Compact headphone",
  "price": 599.99,
  "discountPercentage": 10,
  "rating": 4.9,
  "stock": 20,
  "thumbnail": "https://example.com/headphone.jpg",
  "images": ["https://example.com/headphone.jpg"],
  "category": { "name": "Accessories", "slug": "accessories" }
}
```

Required fields: `title`, `description`, `thumbnail`, and `price`. The title is limited to
200 characters, description to 5,000, thumbnail URL to 2,000, and price must be greater than
zero and at most 1,000,000. `discountPercentage` defaults to `0` (0–100), `rating` to `0`
(0–5), `stock` to `0` (whole number, non-negative), and `images` defaults to the thumbnail
(up to 10 image URLs). A supplied category must exist or be provided as `{name, slug}`.

`201 Created`:

```json
{
  "product": {
    "id": 8,
    "title": "Headphone",
    "description": "Compact headphone",
    "price": "599.99",
    "discountPercentage": 10,
    "rating": 4.9,
    "stock": 20,
    "thumbnail": "https://example.com/headphone.jpg",
    "images": ["https://example.com/headphone.jpg"],
    "categoryId": 2,
    "category": { "id": 2, "name": "Accessories", "slug": "accessories" },
    "createdAt": "2026-12-15T10:00:00.000Z",
    "updatedAt": "2026-12-15T10:00:00.000Z"
  }
}
```

Errors: `400` invalid product/category fields; `401` missing/invalid authentication; `403`
not an admin; `500` unexpected error.

### Replace product

`PUT /api/products/:id` — **Admin**

The request body uses the same complete product schema as **Create product**; this is a
replacement-style update, not a partial update. `id` must be a positive integer.

`200 OK`:

```json
{
  "product": {
    "id": 8,
    "title": "Headphone",
    "description": "Compact headphone",
    "price": "599.99",
    "discountPercentage": 10,
    "rating": 4.9,
    "stock": 20,
    "thumbnail": "https://example.com/headphone.jpg",
    "images": ["https://example.com/headphone.jpg"],
    "categoryId": 2,
    "category": { "id": 2, "name": "Accessories", "slug": "accessories" },
    "createdAt": "2026-12-15T10:00:00.000Z",
    "updatedAt": "2026-12-15T10:05:00.000Z"
  }
}
```

Errors: `400` invalid ID/body/category; `401` missing/invalid authentication; `403` not an
admin; `404` product not found; `500` unexpected error.

### Delete product

`DELETE /api/products/:id` — **Admin**

No request body. `id` must be a positive integer.

`200 OK`:

```json
{ "message": "Product deleted", "id": 8 }
```

Errors: `400` malformed ID; `401` missing/invalid authentication; `403` not an admin;
`404` product not found; `500` unexpected error.

## Order endpoints

### Create order

`POST /api/orders` — **Authentication required**

Request body (checkout form and payment details are not sent to the API):

```json
{
  "items": [
    { "productId": 8, "quantity": 2 }
  ]
}
```

Shipping and payment fields are checked in the storefront only. They are not sent to the API
or stored. The storefront calls this endpoint after the simulated payment form is complete.
It creates a `PAID` order; no real payment is processed.
`items` must contain 1–50 entries. Each `productId` and `quantity` must be a positive integer;
quantity is capped at 100. Repeated product IDs are combined. The server calculates prices
from current product prices and discounts, and decrements inventory in the order transaction.

`201 Created`:

```json
{
  "order": {
    "id": 41,
    "userId": 12,
    "status": "PAID",
    "total": "1079.98",
    "createdAt": "2026-12-15T10:00:00.000Z",
    "items": [
      {
        "id": 52,
        "orderId": 41,
        "productId": 8,
        "quantity": 2,
        "unitPrice": "539.99"
      }
    ]
  }
}
```

Errors: `400` invalid shipping details or invalid/empty items; `401` missing/invalid authentication; `404` one or more
products do not exist; `409` insufficient stock; `500` unexpected error.

### List my orders

`GET /api/orders/mine` — **Authentication required**

No request body. Orders are returned newest first, with items and their products.

`200 OK`: `{ "orders": [ { "id": 41, "userId": 12, "status": "PENDING", "total": "1079.98", "createdAt": "2026-12-15T10:00:00.000Z", "items": [] } ] }`

Errors: `401` missing/invalid authentication; `500` unexpected error.

### Get my order

`GET /api/orders/:id` — **Authentication required**

No request body. A user can only retrieve their own order; another user's order is reported
as not found.

`200 OK`: `{ "order": { "id": 41, "userId": 12, "status": "PENDING", "total": "1079.98", "createdAt": "2026-12-15T10:00:00.000Z", "items": [] } }`

Errors: `400` malformed ID; `401` missing/invalid authentication; `404` order not found or
not owned by the current user; `500` unexpected error.

### List all orders

`GET /api/admin/orders` — **Admin**

No request body. Returns orders newest first, including selected user information and each
item's product summary.

`200 OK`: `{ "orders": [ { "id": 41, "userId": 12, "status": "PENDING", "total": "1079.98", "createdAt": "2026-12-15T10:00:00.000Z", "user": { "id": 12, "name": "Alex Customer", "email": "alex@example.com" }, "items": [] } ] }`

Errors: `401` missing/invalid authentication; `403` not an admin; `500` unexpected error.

### Update order status

`PATCH /api/admin/orders/:id/status` — **Admin**

Request body:

```json
{ "status": "SHIPPED" }
```

Allowed status values are `PENDING`, `PAID`, and `SHIPPED`.

`200 OK`: `{ "order": { "id": 41, "userId": 12, "status": "SHIPPED", "total": "1079.98", "createdAt": "2026-12-15T10:00:00.000Z" } }`

Errors: `400` malformed ID or invalid status; `401` missing/invalid authentication; `403`
not an admin; `404` order not found; `500` unexpected error.
