import AppError from "../utils/error.ts";
import { getRestaurantById } from "../repository/Restaurant.repository.ts";
import {
    getMenuCategoriesByRestaurantId,
    getMenuCategoryById,
    getMenuItemById,
    getMenuItemsByRestaurantId,
} from "../repository/Menu.repository.ts";
import {
    CreateMenuCategoryParams,
    CreateMenuItemParams,
    MenuItemFilters,
    UpdateMenuCategoryParams,
    UpdateMenuItemParams,
} from "../models/Menu.model.ts";
import {
    RequestBodyCreateMenuCategory,
    RequestBodyCreateMenuItem,
    RequestBodyUpdateMenuCategory,
    RequestBodyUpdateMenuItem,
} from "../schema/menu.schema.ts";

export const ensureRestaurantExists = async (restaurantId: string | undefined) => {
    if (!restaurantId) {
        throw new AppError("Access denied", 403);
    }

    const restaurant = await getRestaurantById(restaurantId);
    if (!restaurant) {
        throw new AppError("Access denied", 403);
    }

    return restaurant;
};

export const verifyCategoryBelongsToRestaurant = async (
    restaurantId: string,
    categoryId: string | undefined
) => {
    if (!categoryId) {
        throw new AppError("Access denied", 403);
    }

    const category = await getMenuCategoryById(categoryId);
    if (!category || category.restaurant_id !== restaurantId) {
        throw new AppError("Access denied", 403);
    }

    return category;
};

export const verifyMenuItemBelongsToRestaurant = async (
    restaurantId: string,
    itemId: string | undefined
) => {
    if (!itemId) {
        throw new AppError("Access denied", 403);
    }

    const item = await getMenuItemById(itemId);
    if (!item || item.restaurant_id !== restaurantId) {
        throw new AppError("Access denied", 403);
    }

    return item;
};

export const getStructuredMenuForRestaurant = async (
    restaurantId: string,
    filters: MenuItemFilters = {},
    activeCategoriesOnly = false
) => {
    const [categories, items] = await Promise.all([
        getMenuCategoriesByRestaurantId(restaurantId, activeCategoriesOnly),
        getMenuItemsByRestaurantId(restaurantId, filters),
    ]);

    return {
        categories,
        items,
    };
};

export const buildCreateCategoryPayload = (
    restaurantId: string,
    body: RequestBodyCreateMenuCategory
): CreateMenuCategoryParams => ({
    restaurant_id: restaurantId,
    name: body.name.trim(),
    description: body.description?.trim() || null,
    display_order: body.display_order ?? 0,
    is_active: body.is_active ?? true,
});

export const buildUpdateCategoryPayload = (
    body: RequestBodyUpdateMenuCategory
): UpdateMenuCategoryParams => {
    const payload: UpdateMenuCategoryParams = {};

    if (body.name !== undefined) payload.name = body.name.trim();
    if (body.description !== undefined) {
        payload.description = body.description ? body.description.trim() || null : null;
    }
    if (body.display_order !== undefined) payload.display_order = body.display_order;
    if (body.is_active !== undefined) payload.is_active = body.is_active;

    return payload;
};

export const buildCreateItemPayload = (
    restaurantId: string,
    body: RequestBodyCreateMenuItem
): CreateMenuItemParams => ({
    restaurant_id: restaurantId,
    category_id: body.category_id ?? null,
    name: body.name.trim(),
    description: body.description?.trim() || null,
    price: body.price,
    dietary_type: body.dietary_type ?? "VEG",
    image_id: body.image_id?.trim() || null,
    prep_time_minutes: body.prep_time_minutes ?? null,
    is_available: body.is_available ?? true,
});

export const buildUpdateItemPayload = (body: RequestBodyUpdateMenuItem): UpdateMenuItemParams => {
    const payload: UpdateMenuItemParams = {};

    if (body.category_id !== undefined) payload.category_id = body.category_id;
    if (body.name !== undefined) payload.name = body.name.trim();
    if (body.description !== undefined) {
        payload.description = body.description ? body.description.trim() || null : null;
    }
    if (body.price !== undefined) payload.price = body.price;
    if (body.dietary_type !== undefined) payload.dietary_type = body.dietary_type;
    if (body.image_id !== undefined) {
        payload.image_id = body.image_id ? body.image_id.trim() || null : null;
    }
    if (body.prep_time_minutes !== undefined) payload.prep_time_minutes = body.prep_time_minutes;
    if (body.is_available !== undefined) payload.is_available = body.is_available;

    return payload;
};
