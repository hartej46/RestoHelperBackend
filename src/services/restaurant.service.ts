import AppError from "../utils/error.ts";
import { User } from "../models/User.model.ts";
import { CreateRestaurantParams, UpdateRestaurantParams } from "../models/Restaurant.model.ts";
import { getRestaurantById } from "../repository/Restaurant.repository.ts";
import {
    RequestBodyCreateRestaurant,
    RequestBodyUpdateRestaurant,
} from "../schema/restaurant.schema.ts";

export const getParamString = (param: string | string[] | undefined): string | undefined => {
    return Array.isArray(param) ? param[0] : param;
};

/**
 * Validates requester authentication, restaurant presence, and ownership.
 * Throws a single unified error to prevent information leakage to attackers.
 */
export const verifyRestaurantOwner = async (
    user: User | undefined,
    rawRestaurantId: string | string[] | undefined
) => {
    const restaurantId = getParamString(rawRestaurantId);
    if (!user || !restaurantId) {
        throw new AppError("Access denied", 403);
    }

    const restaurant = await getRestaurantById(restaurantId);
    if (!restaurant || String(restaurant.owner_id) !== String(user.id)) {
        throw new AppError("Access denied", 403);
    }

    return { restaurant, restaurantId };
};

export const formatTimeString = (time: string | undefined): string => {
    if (!time) return "00:00:00";
    const parts = time.split(":");
    const h = parts[0]?.padStart(2, "0") || "00";
    const m = parts[1]?.padStart(2, "0") || "00";
    const s = parts[2]?.padStart(2, "0") || "00";
    return `${h}:${m}:${s}`;
};

const normalizeNullableText = (value: string | null | undefined): string | null | undefined => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
};

export const buildCreateRestaurantPayload = (
    body: RequestBodyCreateRestaurant,
    user: User
): CreateRestaurantParams => {
    const ownerId = parseInt(user.id, 10);
    if (Number.isNaN(ownerId)) {
        throw new AppError("Invalid user ID", 400);
    }

    const rawOpeningTime = body.opening_time || body.openingTimeSchema;
    const rawClosingTime = body.closing_time || body.closingTime;

    if (!rawOpeningTime || !rawClosingTime) {
        throw new AppError("Both opening and closing times are required", 400);
    }

    let moreInfo: string[] | null = null;
    if (Array.isArray(body.more_info)) {
        moreInfo = body.more_info;
    } else if (typeof body.more_info === "string" && body.more_info.trim() !== "") {
        moreInfo = [body.more_info.trim()];
    }

    return {
        owner_id: ownerId,
        restaurant_name: body.restaurantName.trim(),
        description: body.description?.trim() || null,
        address: body.address.trim(),
        phone_no: body.phone_no?.trim() || body.restaurantPhoneNumber?.trim() || null,
        email_id: body.email_id?.trim() || user.email,
        opening_time: formatTimeString(rawOpeningTime),
        closing_time: formatTimeString(rawClosingTime),
        website_url: body.website_url?.trim() || null,
        logo_id: body.logo_id?.trim() || null,
        avg_dining_price: body.avg_dining_price?.trim() || null,
        more_info: moreInfo,
        status: "Active",
        is_open: false,
    };
};

export const buildUpdateRestaurantPayload = (
    body: RequestBodyUpdateRestaurant
): UpdateRestaurantParams => {
    const payload: UpdateRestaurantParams = {};

    const restaurantName = body.restaurant_name ?? body.restaurantName;
    if (restaurantName !== undefined) {
        payload.restaurant_name = restaurantName.trim();
    }

    if (body.description !== undefined) {
        payload.description = normalizeNullableText(body.description);
    }

    if (body.address !== undefined) {
        payload.address = body.address.trim();
    }

    const phoneNo = body.phone_no ?? body.restaurantPhoneNumber;
    if (phoneNo !== undefined) {
        payload.phone_no = normalizeNullableText(phoneNo);
    }

    if (body.email_id !== undefined) {
        payload.email_id = body.email_id.trim();
    }

    const rawOpeningTime = body.opening_time ?? body.openingTimeSchema;
    if (rawOpeningTime !== undefined) {
        payload.opening_time = formatTimeString(rawOpeningTime);
    }

    const rawClosingTime = body.closing_time ?? body.closingTime;
    if (rawClosingTime !== undefined) {
        payload.closing_time = formatTimeString(rawClosingTime);
    }

    if (body.website_url !== undefined) {
        payload.website_url = normalizeNullableText(body.website_url);
    }

    if (body.logo_id !== undefined) {
        payload.logo_id = normalizeNullableText(body.logo_id);
    }

    if (body.avg_dining_price !== undefined) {
        payload.avg_dining_price = normalizeNullableText(body.avg_dining_price);
    }

    if (body.status !== undefined) {
        payload.status = body.status;
    }

    return payload;
};
