import pg from "pg";
import config from "../config";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.connection_string,
});

const initDb = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(200) NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT DEFAULT 'attendee' NOT NULL
                CHECK (role IN ('attendee', 'organizer')),
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            )
            `);
    await pool.query(`

            CREATE TABLE IF NOT EXISTS events(
                id SERIAL PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT NOT NULL,
                date TIMESTAMP NOT NULL,
                location TEXT NOT NULL,
                total_seats INT NOT NULL
                CHECK (total_seats > 0),
                available_seats INT NOT NULL
                CHECK 
                (available_seats >=0 AND available_seats <= total_seats),
                price DECIMAL(10 , 2) NOT NULL
                CHECK (price >= 0),
                organizer_id INT UNIQUE NOT NULL 
                REFERENCES users(id) ON DELETE CASCADE,
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            )
        `);

    await pool.query(`

            CREATE TABLE IF NOT EXISTS bookings (
            id SERIAL PRIMARY KEY,
            event_id INT UNIQUE NOT NULL 
            REFERENCES events(id) ON DELETE CASCADE,
            attendee_id INT UNIQUE NOT NULL
            REFERENCES users(id) ON DELETE CASCADE,
            tickets_booked INT NOT NULL 
            CHECK ( tickets_booked > 0),
            total_price DECIMAL(10 , 2) NOT NULL,
            status VARCHAR(12) DEFAULT 'confirmed' NOT NULL
            CHECK ( status IN ('confirmed', 'cancelled')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
        `)

    console.log("Database Initialized Successfully");
  } catch (error: any) {
    throw new Error("Database Initialization failed", error);
  }
};

export default initDb;
