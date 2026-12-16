import asyncHandler from "../utils/asyncHandler.ts";
import AppError from "../utils/error.ts";
import { Request, Response } from "express";
import { User } from "../models/User.model.ts";
import {
    createRestaurant,
    deactivateRestaurantById,
    deleteRestaurantById,
    getRestaurantById,
    getRestaurantsByOwnerId,
    updateRestaurantById,
    updateRestaurantContactDetails,
    updateRestaurantStatus,
} from "../repository/Restaurant.repository.ts";
import {
    RequestBodyCreateRestaurant,
    RequestBodyToggleRestaurantStatus,
    RequestBodyUpdateRestaurant,
    RequestBodyUpdateRestaurantContact,
} from "../schema/restaurant.schema.ts";
import {
    buildCreateRestaurantPayload,
    buildUpdateRestaurantPayload,
    formatTimeString,
    getParamString,
    verifyRestaurantOwner,
} from "../services/restaurant.service.ts";

interface AuthenticatedRequest extends Request {
    user?: User;
}

export const createNewRestaurant = asyncHandler(
    async (req: AuthenticatedRequest, res: Response) => {
        const user = req.user;
        if (!user) {
            throw new AppError("Authentication is required to create a restaurant", 401);
        }

        const body: RequestBodyCreateRestaurant = req.body;
        const payload = buildCreateRestaurantPayload(body, user);
        const newRestaurant = await createRestaurant(payload);

        return res.status(201).json({
            success: true,
            message: "Restaurant created successfully",
            data: newRestaurant,
        });
    }
);

export const getMyRestaurants = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = req.user;
    if (!user) {
        throw new AppError("Authentication is required", 401);
    }

    const restaurants = await getRestaurantsByOwnerId(user.id);

    return res.status(200).json({
        success: true,
        message: "Restaurants fetched successfully",
        data: restaurants,
    });
});

export const getRestaurant = asyncHandler(async (req: Request, res: Response) => {
    const id = getParamString(req.params.id);
    if (!id) {
        throw new AppError("Restaurant ID is required", 400);
    }

    const restaurant = await getRestaurantById(id);
    if (!restaurant) {
        throw new AppError("Restaurant not found", 404);
    }

    return res.status(200).json({
        success: true,
        message: "Restaurant fetched successfully",
        data: restaurant,
    });
});

export const updateRestaurant = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { restaurantId } = await verifyRestaurantOwner(req.user, req.params.id);

    const body: RequestBodyUpdateRestaurant = req.body;
    const updatePayload = buildUpdateRestaurantPayload(body);

    if (Object.keys(updatePayload).length === 0) {
        throw new AppError("At least one field must be provided to update the restaurant", 400);
    }

    const updated = await updateRestaurantById(restaurantId, updatePayload);

    return res.status(200).json({
        success: true,
        message: "Restaurant updated successfully",
        data: updated,
    });
});

export const updateRestaurantContact = asyncHandler(
    async (req: AuthenticatedRequest, res: Response) => {
        const { restaurant, restaurantId } = await verifyRestaurantOwner(req.user, req.params.id);

        const body: RequestBodyUpdateRestaurantContact = req.body;
        const emailId = body.email_id?.trim() ?? restaurant.email_id;
        const phoneNo = body.phone_no !== undefined ? body.phone_no.trim() : restaurant.phone_no;
        const status = body.status ?? restaurant.status;
        const openingTime = body.opening_time
            ? formatTimeString(body.opening_time)
            : restaurant.opening_time;
        const closingTime = body.closing_time
            ? formatTimeString(body.closing_time)
            : restaurant.closing_time;

        const updated = await updateRestaurantContactDetails(
            restaurantId,
            emailId,
            phoneNo,
            status,
            openingTime,
            closingTime
        );

        return res.status(200).json({
            success: true,
            message: "Restaurant contact details updated successfully",
            data: updated,
        });
    }
);

export const toggleRestaurantStatus = asyncHandler(
    async (req: AuthenticatedRequest, res: Response) => {
        const { restaurantId } = await verifyRestaurantOwner(req.user, req.params.id);
        const { isOpen }: RequestBodyToggleRestaurantStatus = req.body;

        const updated = await updateRestaurantStatus(restaurantId, isOpen);

        return res.status(200).json({
            success: true,
            message: `Restaurant is now ${isOpen ? "open" : "closed"}`,
            data: updated,
        });
    }
);

export const deactivateRestaurant = asyncHandler(
    async (req: AuthenticatedRequest, res: Response) => {
        const { restaurantId } = await verifyRestaurantOwner(req.user, req.params.id);

        const deactivated = await deactivateRestaurantById(restaurantId);

        return res.status(200).json({
            success: true,
            message: "Restaurant deactivated successfully",
            data: deactivated,
        });
    }
);

export const deleteRestaurant = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { restaurantId } = await verifyRestaurantOwner(req.user, req.params.id);

    const deleted = await deleteRestaurantById(restaurantId);

    return res.status(200).json({
        success: true,
        message: "Restaurant deleted successfully",
        data: deleted,
    });
});
