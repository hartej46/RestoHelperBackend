import Query from "../db/query.ts";
import AppError from "../utils/error.ts";
import {
    CreateMenuCategoryParams,
    CreateMenuItemParams,
    MenuCategory,
    MenuItem,
    MenuItemFilters,
    UpdateMenuCategoryParams,
    UpdateMenuItemParams,
} from "../models/Menu.model.ts";

type QueryParam = string | number | boolean | Date | null;

const handleRepositoryError = (
    error: unknown,
    fallbackMessage: string,
    duplicateMessage?: string
) => {
    if (
        duplicateMessage &&
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: string }).code === "23505"
    ) {
        throw new AppError(duplicateMessage, 409);
    }

    const errorMessage = error instanceof Error ? error.message : fallbackMessage;
    throw new AppError(errorMessage, 500);
};

const buildDynamicUpdate = <T extends object>(
    allowedFields: (keyof T)[],
    data: T
): { setClauses: string[]; values: QueryParam[] } => {
    const setClauses: string[] = [];
    const values: QueryParam[] = [];

    for (const field of allowedFields) {
        const value = data[field];
        if (value !== undefined) {
            values.push((value as QueryParam) ?? null);
            setClauses.push(`${String(field)} = $${values.length}`);
        }
    }

    return { setClauses, values };
};

/**
 * Creates menu_categories and menu_items Postgres SQL schemas.
 *
 * The function is idempotent, so it can safely be executed multiple times.
 *
 * @throws {AppError} when schema creation fails
 */
export const createMenuTables = async () => {
    const createCategoriesTableQuery = `CREATE TABLE IF NOT EXISTS menu_categories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

        restaurant_id UUID NOT NULL
            REFERENCES restaurant(id) ON DELETE CASCADE,

        name VARCHAR(100) NOT NULL,
        description TEXT,
        display_order INTEGER NOT NULL DEFAULT 0,
        is_active BOOLEAN NOT NULL DEFAULT true,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        UNIQUE (restaurant_id, name)
    );`;

    const createItemsTableQuery = `CREATE TABLE IF NOT EXISTS menu_items (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

        restaurant_id UUID NOT NULL
            REFERENCES restaurant(id) ON DELETE CASCADE,

        category_id UUID
            REFERENCES menu_categories(id) ON DELETE SET NULL,

        name VARCHAR(150) NOT NULL,
        description TEXT,
        price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
        dietary_type VARCHAR(20) NOT NULL DEFAULT 'VEG',
        image_id TEXT,
        prep_time_minutes INTEGER CHECK (prep_time_minutes IS NULL OR prep_time_minutes >= 0),
        is_available BOOLEAN NOT NULL DEFAULT true,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        UNIQUE (restaurant_id, name)
    );`;

    try {
        await Query(createCategoriesTableQuery, []);
        await Query(createItemsTableQuery, []);
    } catch (error: unknown) {
        handleRepositoryError(error, "Something went wrong while creating menu tables");
    }
};

export const createMenuCategory = async (data: CreateMenuCategoryParams): Promise<MenuCategory> => {
    const query = `
        INSERT INTO menu_categories (
            restaurant_id,
            name,
            description,
            display_order,
            is_active
        ) VALUES ($1, $2, $3, $4, $5)
        RETURNING *;
    `;

    const values: QueryParam[] = [
        data.restaurant_id,
        data.name,
        data.description ?? null,
        data.display_order ?? 0,
        data.is_active ?? true,
    ];

    try {
        const res = await Query(query, values);
        return res.rows[0];
    } catch (error: unknown) {
        return handleRepositoryError(
            error,
            "Database error in createMenuCategory",
            "A category with this name already exists in this restaurant"
        );
    }
};

export const getMenuCategoriesByRestaurantId = async (
    restaurantId: string,
    activeOnly = false
): Promise<MenuCategory[]> => {
    const query = activeOnly
        ? `SELECT * FROM menu_categories
           WHERE restaurant_id = $1 AND is_active = true
           ORDER BY display_order ASC, created_at ASC;`
        : `SELECT * FROM menu_categories
           WHERE restaurant_id = $1
           ORDER BY display_order ASC, created_at ASC;`;

    try {
        const res = await Query(query, [restaurantId]);
        return res.rows;
    } catch (error: unknown) {
        return handleRepositoryError(error, "Database error in getMenuCategoriesByRestaurantId");
    }
};

export const getMenuCategoryById = async (categoryId: string): Promise<MenuCategory | null> => {
    const query = `SELECT * FROM menu_categories WHERE id = $1;`;

    try {
        const res = await Query(query, [categoryId]);
        return res.rows[0] || null;
    } catch (error: unknown) {
        return handleRepositoryError(error, "Database error in getMenuCategoryById");
    }
};

export const updateMenuCategoryById = async (
    categoryId: string,
    data: UpdateMenuCategoryParams
): Promise<MenuCategory | null> => {
    const allowedFields: (keyof UpdateMenuCategoryParams)[] = [
        "name",
        "description",
        "display_order",
        "is_active",
    ];

    const { setClauses, values } = buildDynamicUpdate(allowedFields, data);
    if (setClauses.length === 0) {
        return getMenuCategoryById(categoryId);
    }

    values.push(categoryId);
    const query = `
        UPDATE menu_categories
        SET ${setClauses.join(", ")}, updated_at = CURRENT_TIMESTAMP
        WHERE id = $${values.length}
        RETURNING *;
    `;

    try {
        const res = await Query(query, values);
        return res.rows[0] || null;
    } catch (error: unknown) {
        return handleRepositoryError(
            error,
            "Database error in updateMenuCategoryById",
            "A category with this name already exists in this restaurant"
        );
    }
};

export const deleteMenuCategoryById = async (categoryId: string): Promise<MenuCategory | null> => {
    const query = `
        DELETE FROM menu_categories
        WHERE id = $1
        RETURNING *;
    `;

    try {
        const res = await Query(query, [categoryId]);
        return res.rows[0] || null;
    } catch (error: unknown) {
        return handleRepositoryError(error, "Database error in deleteMenuCategoryById");
    }
};

export const createMenuItem = async (data: CreateMenuItemParams): Promise<MenuItem> => {
    const query = `
        INSERT INTO menu_items (
            restaurant_id,
            category_id,
            name,
            description,
            price,
            dietary_type,
            image_id,
            prep_time_minutes,
            is_available
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *;
    `;

    const values: QueryParam[] = [
        data.restaurant_id,
        data.category_id ?? null,
        data.name,
        data.description ?? null,
        data.price,
        data.dietary_type ?? "VEG",
        data.image_id ?? null,
        data.prep_time_minutes ?? null,
        data.is_available ?? true,
    ];

    try {
        const res = await Query(query, values);
        return res.rows[0];
    } catch (error: unknown) {
        return handleRepositoryError(
            error,
            "Database error in createMenuItem",
            "A menu item with this name already exists in this restaurant"
        );
    }
};

export const getMenuItemsByRestaurantId = async (
    restaurantId: string,
    filters: MenuItemFilters = {}
): Promise<MenuItem[]> => {
    const conditions: string[] = ["mi.restaurant_id = $1"];
    const values: QueryParam[] = [restaurantId];

    if (filters.categoryId) {
        values.push(filters.categoryId);
        conditions.push(`mi.category_id = $${values.length}`);
    }

    if (filters.availableOnly) {
        conditions.push("mi.is_available = true");
    }

    if (filters.dietaryType) {
        values.push(filters.dietaryType);
        conditions.push(`mi.dietary_type = $${values.length}`);
    }

    const query = `
        SELECT 
            mi.*,
            mc.name AS category_name
        FROM menu_items mi
        LEFT JOIN menu_categories mc ON mi.category_id = mc.id
        WHERE ${conditions.join(" AND ")}
        ORDER BY COALESCE(mc.display_order, 2147483647) ASC, mi.created_at ASC;
    `;

    try {
        const res = await Query(query, values);
        return res.rows;
    } catch (error: unknown) {
        return handleRepositoryError(error, "Database error in getMenuItemsByRestaurantId");
    }
};

export const getMenuItemById = async (itemId: string): Promise<MenuItem | null> => {
    const query = `
        SELECT 
            mi.*,
            mc.name AS category_name
        FROM menu_items mi
        LEFT JOIN menu_categories mc ON mi.category_id = mc.id
        WHERE mi.id = $1;
    `;

    try {
        const res = await Query(query, [itemId]);
        return res.rows[0] || null;
    } catch (error: unknown) {
        return handleRepositoryError(error, "Database error in getMenuItemById");
    }
};

export const updateMenuItemById = async (
    itemId: string,
    data: UpdateMenuItemParams
): Promise<MenuItem | null> => {
    const allowedFields: (keyof UpdateMenuItemParams)[] = [
        "category_id",
        "name",
        "description",
        "price",
        "dietary_type",
        "image_id",
        "prep_time_minutes",
        "is_available",
    ];

    const { setClauses, values } = buildDynamicUpdate(allowedFields, data);
    if (setClauses.length === 0) {
        return getMenuItemById(itemId);
    }

    values.push(itemId);
    const query = `
        UPDATE menu_items
        SET ${setClauses.join(", ")}, updated_at = CURRENT_TIMESTAMP
        WHERE id = $${values.length}
        RETURNING id;
    `;

    try {
        const res = await Query(query, values);
        if (!res.rows[0]) {
            return null;
        }
        return getMenuItemById(itemId);
    } catch (error: unknown) {
        return handleRepositoryError(
            error,
            "Database error in updateMenuItemById",
            "A menu item with this name already exists in this restaurant"
        );
    }
};

export const updateMenuItemAvailability = async (
    itemId: string,
    isAvailable: boolean
): Promise<MenuItem | null> => {
    const query = `
        UPDATE menu_items
        SET is_available = $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING *;
    `;

    try {
        const res = await Query(query, [isAvailable, itemId]);
        return res.rows[0] || null;
    } catch (error: unknown) {
        return handleRepositoryError(error, "Database error in updateMenuItemAvailability");
    }
};

export const deleteMenuItemById = async (itemId: string): Promise<MenuItem | null> => {
    const query = `
        DELETE FROM menu_items
        WHERE id = $1
        RETURNING *;
    `;

    try {
        const res = await Query(query, [itemId]);
        return res.rows[0] || null;
    } catch (error: unknown) {
        return handleRepositoryError(error, "Database error in deleteMenuItemById");
    }
};
