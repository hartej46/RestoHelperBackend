export type DietaryType = "VEG" | "NON_VEG" | "VEGAN" | "EGG";

export interface MenuCategory {
    id: string;
    restaurant_id: string;
    name: string;
    description: string | null;
    display_order: number;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}

export interface CreateMenuCategoryParams {
    restaurant_id: string;
    name: string;
    description?: string | null;
    display_order?: number;
    is_active?: boolean;
}

export interface UpdateMenuCategoryParams {
    name?: string;
    description?: string | null;
    display_order?: number;
    is_active?: boolean;
}

export interface MenuItem {
    id: string;
    restaurant_id: string;
    category_id: string | null;
    category_name?: string | null;
    name: string;
    description: string | null;
    price: string;
    dietary_type: DietaryType;
    image_id: string | null;
    prep_time_minutes: number | null;
    is_available: boolean;
    created_at: Date;
    updated_at: Date;
}

export interface CreateMenuItemParams {
    restaurant_id: string;
    category_id?: string | null;
    name: string;
    description?: string | null;
    price: number;
    dietary_type?: DietaryType;
    image_id?: string | null;
    prep_time_minutes?: number | null;
    is_available?: boolean;
}

export interface UpdateMenuItemParams {
    category_id?: string | null;
    name?: string;
    description?: string | null;
    price?: number;
    dietary_type?: DietaryType;
    image_id?: string | null;
    prep_time_minutes?: number | null;
    is_available?: boolean;
}

export interface MenuItemFilters {
    categoryId?: string;
    availableOnly?: boolean;
    dietaryType?: DietaryType;
}
