import "dotenv/config";
import app from "./app.ts";
import { connectDB } from "./db/db.ts";
import { createTableUser } from "./repository/User.repository.ts";
import { createSessionTable } from "./repository/Session.repository.ts";
import { createRestaurantTable } from "./repository/Restaurant.repository.ts";
import { createRestaurantEmployeeTable } from "./repository/RestaurantEmployee.repository.ts";
import { createMenuTables } from "./repository/Menu.repository.ts";
import { connectRedis } from "./db/redis.ts";

const PORT = process.env.PORT || 8000;

const initDB = async () => {
    await createTableUser();
    await createSessionTable();
    await createRestaurantTable();
    await createRestaurantEmployeeTable();
    await createMenuTables();
    console.log("All database tables initialized successfully");
};

(async () => {
    try {
        await connectDB();
        await connectRedis();
        await initDB();
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (error: unknown) {
        const errorMessage =
            error instanceof Error ? error.message : "Something went wrong while creating server";
        console.error("Failed to start server:", errorMessage);
        process.exit(1);
    }
})();
