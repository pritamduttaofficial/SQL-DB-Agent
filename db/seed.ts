import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { customers, orders, products } from "./schema";

config({ path: ".env.local" });

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

async function main() {
  await db.delete(orders);
  await db.delete(products);
  await db.delete(customers);

  const insertedCustomers = await db
    .insert(customers)
    .values([
      { name: "Alice Johnson", email: "alice@example.com" },
      { name: "Bob Smith", email: "bob@example.com" },
      { name: "Carol Lee", email: "carol@example.com" },
    ])
    .returning();

  const insertedProducts = await db
    .insert(products)
    .values([
      { name: "Laptop", category: "Electronics", price: "999.99", stock: 10 },
      { name: "Headphones", category: "Electronics", price: "149.99", stock: 50 },
      { name: "Coffee Maker", category: "Home", price: "79.99", stock: 25 },
      { name: "Desk Chair", category: "Furniture", price: "249.99", stock: 15 },
    ])
    .returning();

  await db.insert(orders).values([
    {
      customerId: insertedCustomers[0].id,
      productId: insertedProducts[0].id,
      quantity: 1,
      total: "999.99",
    },
    {
      customerId: insertedCustomers[1].id,
      productId: insertedProducts[1].id,
      quantity: 2,
      total: "299.98",
    },
    {
      customerId: insertedCustomers[2].id,
      productId: insertedProducts[2].id,
      quantity: 1,
      total: "249.99",
    },
  ]);

  console.log("Seeded database");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
