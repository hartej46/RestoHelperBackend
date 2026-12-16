import { ZodType } from "zod";
import asyncHandler from "../utils/asyncHandler.ts";
import AppError from "../utils/error.ts";
import { CreateUserSchema } from "../schema/user.schema.ts";
import {
    CreateNewRestaurant,
    ToggleRestaurantStatusSchema,
    UpdateRestaurantContactSchema,
    UpdateRestaurantSchema,
} from "../schema/restaurant.schema.ts";
import {
    AddEmployeeSchema,
    UpdateEmployeeRoleSchema,
    UpdateEmployeeStatusSchema,
} from "../schema/restaurantEmployee.schema.ts";
import { AddRestaurantTagsSchema } from "../schema/restaurantMoreInfo.schema.ts";
import {
    CreateMenuCategorySchema,
    CreateMenuItemSchema,
    ToggleMenuItemAvailabilitySchema,
    UpdateMenuCategorySchema,
    UpdateMenuItemSchema,
} from "../schema/menu.schema.ts";

const createBodyValidator = <T>(schema: ZodType<T>) =>
    asyncHandler(async (req, _res, next) => {
        const result = schema.safeParse(req.body);

        if (!result.success) throw new AppError(result.error.issues[0].message, 400);

        req.body = result.data;
        return next();
    });

export const validateNewUser = asyncHandler(async (req, res, next) => {
    const result = CreateUserSchema.safeParse(req.body);

    if (!result.success) throw new AppError(result.error.issues[0].message, 400);

    return next();
});

export const validateNewRestaurant = createBodyValidator(CreateNewRestaurant);

export const validateUpdateRestaurant = createBodyValidator(UpdateRestaurantSchema);

export const validateUpdateRestaurantContact = createBodyValidator(UpdateRestaurantContactSchema);

export const validateToggleRestaurantStatus = createBodyValidator(ToggleRestaurantStatusSchema);

export const validateAddEmployee = createBodyValidator(AddEmployeeSchema);

export const validateUpdateEmployeeRole = createBodyValidator(UpdateEmployeeRoleSchema);

export const validateUpdateEmployeeStatus = createBodyValidator(UpdateEmployeeStatusSchema);

export const validateAddRestaurantTags = createBodyValidator(AddRestaurantTagsSchema);

export const validateCreateMenuCategory = createBodyValidator(CreateMenuCategorySchema);

export const validateUpdateMenuCategory = createBodyValidator(UpdateMenuCategorySchema);

export const validateCreateMenuItem = createBodyValidator(CreateMenuItemSchema);

export const validateUpdateMenuItem = createBodyValidator(UpdateMenuItemSchema);

export const validateToggleMenuItemAvailability = createBodyValidator(
    ToggleMenuItemAvailabilitySchema
);
