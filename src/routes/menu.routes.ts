import { Router } from "express";
import {
    createCategory,
    createItem,
    deleteCategory,
    deleteItem,
    getMenuItem,
    getRestaurantCategories,
    getRestaurantMenu,
    toggleItemAvailability,
    updateCategory,
    updateItem,
} from "../controllers/menu.controller.ts";
import { authentication } from "../middlewares/auth.middleware.ts";
import { requireRestaurantStaff } from "../middlewares/restaurantAccess.middleware.ts";
import {
    validateCreateMenuCategory,
    validateCreateMenuItem,
    validateToggleMenuItemAvailability,
    validateUpdateMenuCategory,
    validateUpdateMenuItem,
} from "../middlewares/validateBody.ts";

const menuRouter = Router({ mergeParams: true });

menuRouter.get("/", getRestaurantMenu);

menuRouter.get("/categories", getRestaurantCategories);
menuRouter.post(
    "/categories",
    authentication,
    requireRestaurantStaff(["MANAGER"]),
    validateCreateMenuCategory,
    createCategory
);
menuRouter.patch(
    "/categories/:categoryId",
    authentication,
    requireRestaurantStaff(["MANAGER"]),
    validateUpdateMenuCategory,
    updateCategory
);
menuRouter.delete(
    "/categories/:categoryId",
    authentication,
    requireRestaurantStaff(["MANAGER"]),
    deleteCategory
);

menuRouter.get("/items/:itemId", getMenuItem);
menuRouter.post(
    "/items",
    authentication,
    requireRestaurantStaff(["MANAGER", "CHEF"]),
    validateCreateMenuItem,
    createItem
);
menuRouter.patch(
    "/items/:itemId",
    authentication,
    requireRestaurantStaff(["MANAGER", "CHEF"]),
    validateUpdateMenuItem,
    updateItem
);
menuRouter.patch(
    "/items/:itemId/availability",
    authentication,
    requireRestaurantStaff(["MANAGER", "CHEF", "WAITER"]),
    validateToggleMenuItemAvailability,
    toggleItemAvailability
);
menuRouter.delete(
    "/items/:itemId",
    authentication,
    requireRestaurantStaff(["MANAGER"]),
    deleteItem
);

export default menuRouter;
