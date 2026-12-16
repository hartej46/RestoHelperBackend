import AppError from "../utils/error.ts";
import { User } from "../models/User.model.ts";
import { getRestaurantById } from "../repository/Restaurant.repository.ts";
import { getEmployeeByRestaurantAndUserId } from "../repository/RestaurantEmployee.repository.ts";
import { getParamString } from "./restaurant.service.ts";

export { getParamString, verifyRestaurantOwner } from "./restaurant.service.ts";

/**
 * Validates that the requester is either the restaurant owner or an ACTIVE employee
 * with one of the allowed roles (when specified).
 * Throws a single unified error to prevent information leakage.
 */
export const verifyRestaurantAccess = async (
    user: User | undefined,
    rawRestaurantId: string | string[] | undefined,
    allowedRoles?: string[]
) => {
    const restaurantId = getParamString(rawRestaurantId);
    if (!user || !restaurantId) {
        throw new AppError("Access denied", 403);
    }

    const restaurant = await getRestaurantById(restaurantId);
    if (!restaurant) {
        throw new AppError("Access denied", 403);
    }

    if (String(restaurant.owner_id) === String(user.id)) {
        return { restaurant, restaurantId, employee: null, isOwner: true };
    }

    const userId = parseInt(user.id, 10);
    if (Number.isNaN(userId)) {
        throw new AppError("Access denied", 403);
    }

    const employee = await getEmployeeByRestaurantAndUserId(restaurantId, userId);
    if (!employee || employee.status.toUpperCase() !== "ACTIVE") {
        throw new AppError("Access denied", 403);
    }

    if (allowedRoles && allowedRoles.length > 0) {
        const normalizedRoles = allowedRoles.map((role) => role.trim().toUpperCase());
        if (!normalizedRoles.includes(employee.role.toUpperCase())) {
            throw new AppError("Access denied", 403);
        }
    }

    return { restaurant, restaurantId, employee, isOwner: false };
};
