import { Request } from "express";
import asyncHandler from "../utils/asyncHandler.ts";
import { Restaurant } from "../models/Restaurant.model.ts";
import { RestaurantEmployee } from "../models/RestaurantEmployee.model.ts";
import { User } from "../models/User.model.ts";
import {
    verifyRestaurantAccess,
    verifyRestaurantOwner,
} from "../services/restaurantEmployee.service.ts";

export interface RestaurantAuthenticatedRequest extends Request {
    user?: User;
    restaurant?: Restaurant;
    restaurantId?: string;
    restaurantEmployee?: RestaurantEmployee | null;
}

export const requireRestaurantOwner = asyncHandler(
    async (req: RestaurantAuthenticatedRequest, _res, next) => {
        const { restaurant, restaurantId } = await verifyRestaurantOwner(
            req.user,
            req.params.restaurantId || req.params.id
        );

        req.restaurant = restaurant;
        req.restaurantId = restaurantId;
        return next();
    }
);

export const requireRestaurantStaff = (allowedRoles?: string[]) =>
    asyncHandler(async (req: RestaurantAuthenticatedRequest, _res, next) => {
        const { restaurant, restaurantId, employee } = await verifyRestaurantAccess(
            req.user,
            req.params.restaurantId || req.params.id,
            allowedRoles
        );

        req.restaurant = restaurant;
        req.restaurantId = restaurantId;
        req.restaurantEmployee = employee;
        return next();
    });
