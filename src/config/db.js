import { MongoClient } from "mongodb";

// One client is shared by the whole app.
const client = new MongoClient(process.env.MONGODB_URI);

export const db = client.db("wedplan");

// Collections used by the app.
export const usersCollection = db.collection("user"); // Better Auth users
export const servicesCollection = db.collection("services");
export const bookingsCollection = db.collection("bookings");
export const transactionsCollection = db.collection("transactions");

// Connect once when the server starts.
export async function connectToMongoDB() {
  await client.connect();
  console.log("MongoDB connected");
}
