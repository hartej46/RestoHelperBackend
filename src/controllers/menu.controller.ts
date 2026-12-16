import { Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler.ts";
import AppError from "../utils/error.ts";
import { DietaryType, MenuItemFilters } from "../models/Menu.model.ts";
import { RestaurantAuthenticatedRequest } from "../middlewares/restaurantAccess.middleware.ts";
import {
    createMenuCategory,
    createMenuItem,
    deleteMenuCategoryById,
    deleteMenuItemById,
    getMenuCategoriesByRestaurantId,
    updateMenuCategoryById,
    updateMenuItemAvailability,
    updateMenuItemById,
} from "../repository/Menu.repository.ts";
import {
    RequestBodyCreateMenuCategory,
    RequestBodyCreateMenuItem,
    RequestBodyToggleMenuItemAvailability,
    RequestBodyUpdateMenuCategory,
    RequestBodyUpdateMenuItem,
} from "../schema/menu.schema.ts";
import { getParamString } from "../services/restaurant.service.ts";
import {
    buildCreateCategoryPayload,
    buildCreateItemPayload,
    buildUpdateCategoryPayload,
    buildUpdateItemPayload,
    ensureRestaurantExists,
    getStructuredMenuForRestaurant,
    verifyCategoryBelongsToRestaurant,
    verifyMenuItemBelongsToRestaurant,
} from "../services/menu.service.ts";

const allowedDietaryTypes: DietaryType[] = ["VEG", "NON_VEG", "VEGAN", "EGG"];

export const getRestaurantMenu = asyncHandler(async (req: Request, res: Response) => {
    const restaurantId = getParamString(req.params.restaurantId || req.params.id);
    await ensureRestaurantExists(restaurantId);

    const filters: MenuItemFilters = {};
    if (typeof req.query.categoryId === "string" && req.query.categoryId.trim()) {
        filters.categoryId = req.query.categoryId.trim();
    }
    if (req.query.availableOnly === "true") {
        filters.availableOnly = true;
    }
    if (typeof req.query.dietaryType === "string") {
        const normalizedDietary = req.query.dietaryType.trim().toUpperCase() as DietaryType;
        if (!allowedDietaryTypes.includes(normalizedDietary)) {
            throw new AppError("Invalid dietaryType filter", 400);
        }
        filters.dietaryType = normalizedDietary;
    }

    const activeCategoriesOnly = req.query.activeOnly === "true";
    const menu = await getStructuredMenuForRestaurant(restaurantId!, filters, activeCategoriesOnly);

    return res.status(200).json({
        success: true,
        message: "Restaurant menu fetched successfully",
        data: menu,
    });
});

export const getRestaurantCategories = asyncHandler(async (req: Request, res: Response) => {
    const restaurantId = getParamString(req.params.restaurantId || req.params.id);
    await ensureRestaurantExists(restaurantId);

    const activeOnly = req.query.activeOnly === "true";
    const categories = await getMenuCategoriesByRestaurantId(restaurantId!, activeOnly);

    return res.status(200).json({
        success: true,
        message: "Menu categories fetched successfully",
        data: categories,
    });
});

export const getMenuItem = asyncHandler(async (req: Request, res: Response) => {
    const restaurantId = getParamString(req.params.restaurantId || req.params.id);
    const itemId = getParamString(req.params.itemId);

    await ensureRestaurantExists(restaurantId);
    const item = await verifyMenuItemBelongsToRestaurant(restaurantId!, itemId);

    return res.status(200).json({
        success: true,
        message: "Menu item fetched successfully",
        data: item,
    });
});

export const createCategory = asyncHandler(
    async (req: RestaurantAuthenticatedRequest, res: Response) => {
        const restaurantId = req.restaurantId!;
        const body: RequestBodyCreateMenuCategory = req.body;

        const payload = buildCreateCategoryPayload(restaurantId, body);
        const category = await createMenuCategory(payload);

        return res.status(201).json({
            success: true,
            message: "Menu category created successfully",
            data: category,
        });
    }
);

export const updateCategory = asyncHandler(
    async (req: RestaurantAuthenticatedRequest, res: Response) => {
        const restaurantId = req.restaurantId!;
        const categoryId = getParamString(req.params.categoryId);

        await verifyCategoryBelongsToRestaurant(restaurantId, categoryId);

        const body: RequestBodyUpdateMenuCategory = req.body;
        const payload = buildUpdateCategoryPayload(body);
        const updated = await updateMenuCategoryById(categoryId!, payload);

        return res.status(200).json({
            success: true,
            message: "Menu category updated successfully",
            data: updated,
        });
    }
);

export const deleteCategory = asyncHandler(
    async (req: RestaurantAuthenticatedRequest, res: Response) => {
        const restaurantId = req.restaurantId!;
        const categoryId = getParamString(req.params.categoryId);

        await verifyCategoryBelongsToRestaurant(restaurantId, categoryId);

        const deleted = await deleteMenuCategoryById(categoryId!);

        return res.status(200).json({
            success: true,
            message: "Menu category deleted successfully",
            data: deleted,
        });
    }
);

export const createItem = asyncHandler(
    async (req: RestaurantAuthenticatedRequest, res: Response) => {
        const restaurantId = req.restaurantId!;
        const body: RequestBodyCreateMenuItem = req.body;

        if (body.category_id) {
            await verifyCategoryBelongsToRestaurant(restaurantId, body.category_id);
        }

        const payload = buildCreateItemPayload(restaurantId, body);
        const item = await createMenuItem(payload);

        return res.status(201).json({
            success: true,
            message: "Menu item created successfully",
            data: item,
        });
    }
);

export const updateItem = asyncHandler(
    async (req: RestaurantAuthenticatedRequest, res: Response) => {
        const restaurantId = req.restaurantId!;
        const itemId = getParamString(req.params.itemId);

        await verifyMenuItemBelongsToRestaurant(restaurantId, itemId);

        const body: RequestBodyUpdateMenuItem = req.body;
        if (body.category_id) {
            await verifyCategoryBelongsToRestaurant(restaurantId, body.category_id);
        }

        const payload = buildUpdateItemPayload(body);
        const updated = await updateMenuItemById(itemId!, payload);

        return res.status(200).json({
            success: true,
            message: "Menu item updated successfully",
            data: updated,
        });
    }
);

export const toggleItemAvailability = asyncHandler(
    async (req: RestaurantAuthenticatedRequest, res: Response) => {
        const restaurantId = req.restaurantId!;
        const itemId = getParamString(req.params.itemId);

        await verifyMenuItemBelongsToRestaurant(restaurantId, itemId);

        const { is_available }: RequestBodyToggleMenuItemAvailability = req.body;
        const updated = await updateMenuItemAvailability(itemId!, is_available);

        return res.status(200).json({
            success: true,
            message: `Menu item is now ${is_available ? "available" : "unavailable"}`,
            data: updated,
        });
    }
);

export const deleteItem = asyncHandler(
    async (req: RestaurantAuthenticatedRequest, res: Response) => {
        const restaurantId = req.restaurantId!;
        const itemId = getParamString(req.params.itemId);

        await verifyMenuItemBelongsToRestaurant(restaurantId, itemId);

        const deleted = await deleteMenuItemById(itemId!);

        return res.status(200).json({
            success: true,
            message: "Menu item deleted successfully",
            data: deleted,
        });
    }
);
