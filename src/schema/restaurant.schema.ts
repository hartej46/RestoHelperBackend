import { z } from "zod";

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;

const optionalTimeSchema = z
    .string()
    .trim()
    .regex(timeRegex, {
        message: "Invalid time format. Expected HH:MM or HH:MM:SS (24-hour format)",
    })
    .optional();

const optionalPhoneSchema = z
    .string()
    .trim()
    .transform((val) => (val === "" ? undefined : val))
    .pipe(
        z
            .string()
            .min(10, { message: "Phone number must be at least 10 characters long" })
            .optional()
    )
    .optional();

export const CreateNewRestaurant = z
    .object({
        restaurantName: z.string().trim().min(1, "Restaurant name is required."),
        description: z.string().trim().optional(),
        address: z.string().trim().min(5, "Address must be at least 5 characters long."),
        restaurantPhoneNumber: optionalPhoneSchema,
        phone_no: z.string().trim().optional(),
        email_id: z.string().trim().email("Invalid email address").optional(),
        openingTimeSchema: optionalTimeSchema,
        opening_time: optionalTimeSchema,
        closing_time: optionalTimeSchema,
        closingTime: optionalTimeSchema,
        website_url: z.string().trim().optional(),
        logo_id: z.string().trim().optional(),
        avg_dining_price: z.string().trim().optional(),
        more_info: z.union([z.string(), z.array(z.string())]).optional(),
    })
    .refine((data) => data.opening_time || data.openingTimeSchema, {
        message: "Opening time is required (e.g. '09:00')",
        path: ["opening_time"],
    })
    .refine((data) => data.closing_time || data.closingTime, {
        message: "Closing time is required (e.g. '22:00')",
        path: ["closing_time"],
    });

export const UpdateRestaurantSchema = z
    .object({
        restaurantName: z.string().trim().min(1, "Restaurant name cannot be empty.").optional(),
        restaurant_name: z.string().trim().min(1, "Restaurant name cannot be empty.").optional(),
        description: z.string().trim().nullable().optional(),
        address: z.string().trim().min(5, "Address must be at least 5 characters long.").optional(),
        restaurantPhoneNumber: optionalPhoneSchema,
        phone_no: optionalPhoneSchema,
        email_id: z.string().trim().email("Invalid email address").optional(),
        openingTimeSchema: optionalTimeSchema,
        opening_time: optionalTimeSchema,
        closing_time: optionalTimeSchema,
        closingTime: optionalTimeSchema,
        website_url: z.string().trim().nullable().optional(),
        logo_id: z.string().trim().nullable().optional(),
        avg_dining_price: z.string().trim().nullable().optional(),
        status: z.enum(["Active", "Inactive"]).optional(),
    })
    .refine((data) => Object.values(data).some((val) => val !== undefined), {
        message: "At least one field must be provided to update the restaurant",
    });

export const UpdateRestaurantContactSchema = z
    .object({
        email_id: z.string().trim().email("Invalid email address").optional(),
        phone_no: optionalPhoneSchema,
        status: z.enum(["Active", "Inactive"]).optional(),
        opening_time: optionalTimeSchema,
        closing_time: optionalTimeSchema,
    })
    .refine((data) => Object.values(data).some((val) => val !== undefined), {
        message: "At least one contact or timing field must be provided",
    });

export const ToggleRestaurantStatusSchema = z.object({
    isOpen: z.boolean({ message: "isOpen boolean field is required" }),
});

export type RequestBodyCreateRestaurant = z.infer<typeof CreateNewRestaurant>;

export type RequestBodyUpdateRestaurant = z.infer<typeof UpdateRestaurantSchema>;

export type RequestBodyUpdateRestaurantContact = z.infer<typeof UpdateRestaurantContactSchema>;

export type RequestBodyToggleRestaurantStatus = z.infer<typeof ToggleRestaurantStatusSchema>;
