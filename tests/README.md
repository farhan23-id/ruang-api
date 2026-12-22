# Strategi Testing

- `tests/unit`: tanpa database. Prisma di-mock.
- `tests/integration`: menguji request lewat `app` dengan Supertest.

## Mock Prisma (ESM)

Berlaku setelah ada instance bersama di `src/lib/prisma.ts`.
`hasStock` di bawah hanya contoh.

```ts
import { jest } from "@jest/globals";

const findUnique = jest.fn<() => Promise<{ stock: number } | null>>();

jest.unstable_mockModule("../../src/lib/prisma.js", () => ({
  prisma: { product: { findUnique } },
}));

const { hasStock } = await import("../../src/services/stock.js");

it("menolak jika stok kurang", async () => {
  findUnique.mockResolvedValue({ stock: 5 });
  await expect(hasStock("p1", 6)).resolves.toBe(false);
});
```
