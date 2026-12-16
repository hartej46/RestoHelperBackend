import { z } from "zod";

const dietaryTypeSchema = z.enum(["VEG", "NON_VEG", "VEGAN", "EGG"]);

export const CreateMenuCategorySchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Category name is required")
        .max(100, "Category name cannot exceed 100 characters"),
    description: z.string().trim().nullable().optional(),
    display_order: z.number().int().min(0, "Display order cannot be negative").optional(),
    is_active: z.boolean().optional(),
});

export const UpdateMenuCategorySchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1, "Category name cannot be empty")
            .max(100, "Category name cannot exceed 100 characters")
            .optional(),
        description: z.string().trim().nullable().optional(),
        display_order: z.number().int().min(0, "Display order cannot be negative").optional(),
        is_active: z.boolean().optional(),
    })
    .refine((data) => Object.values(data).some((val) => val !== undefined), {
        message: "At least one field must be provided to update the category",
    });

export const CreateMenuItemSchema = z.object({
    category_id: z.string().uuid("Invalid category ID").nullable().optional(),
    name: z
        .string()
        .trim()
        .min(1, "Item name is required")
        .max(150, "Item name cannot exceed 150 characters"),
    description: z.string().trim().nullable().optional(),
    price: z.number().min(0, "Price cannot be negative"),
    dietary_type: dietaryTypeSchema.optional(),
    image_id: z.string().trim().nullable().optional(),
    prep_time_minutes: z
        .number()
        .int()
        .min(0, "Preparation time cannot be negative")
        .nullable()
        .optional(),
    is_available: z.boolean().optional(),
});

export const UpdateMenuItemSchema = z
    .object({
        category_id: z.string().uuid("Invalid category ID").nullable().optional(),
        name: z
            .string()
            .trim()
            .min(1, "Item name cannot be empty")
            .max(150, "Item name cannot exceed 150 characters")
            .optional(),
        description: z.string().trim().nullable().optional(),
        price: z.number().min(0, "Price cannot be negative").optional(),
        dietary_type: dietaryTypeSchema.optional(),
        image_id: z.string().trim().nullable().optional(),
        prep_time_minutes: z
            .number()
            .int()
            .min(0, "Preparation time cannot be negative")
            .nullable()
            .optional(),
        is_available: z.boolean().optional(),
    })
    .refine((data) => Object.values(data).some((val) => val !== undefined), {
        message: "At least one field must be provided to update the menu item",
    });

export const ToggleMenuItemAvailabilitySchema = z.object({
    is_available: z.boolean({ message: "is_available boolean field is required" }),
});

export type RequestBodyCreateMenuCategory = z.infer<typeof CreateMenuCategorySchema>;

export type RequestBodyUpdateMenuCategory = z.infer<typeof UpdateMenuCategorySchema>;

export type RequestBodyCreateMenuItem = z.infer<typeof CreateMenuItemSchema>;

export type RequestBodyUpdateMenuItem = z.infer<typeof UpdateMenuItemSchema>;

export type RequestBodyToggleMenuItemAvailability = z.infer<
    typeof ToggleMenuItemAvailabilitySchema
>;
