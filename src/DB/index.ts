import pg from "pg";
import config from "../config";

const {Pool} = pg;

export const pool = new Pool({
    connectionString: config.connection_string,
})


const initDb = async() => {
    try {
        
        console.log("Database Initialized Successfully")
    } catch (error: any) {
        throw new Error("Database Initialization failed", error.message)
    }
}

export default initDb;