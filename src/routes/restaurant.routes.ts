import { Router } from "express";
import {
    createNewRestaurant,
    deactivateRestaurant,
    deleteRestaurant,
    getMyRestaurants,
    getRestaurant,
    toggleRestaurantStatus,
    updateRestaurant,
    updateRestaurantContact,
} from "../controllers/restaurant.controller.ts";
import { getMyEmployedRestaurants } from "../controllers/restaurantEmployee.controller.ts";
import { authentication } from "../middlewares/auth.middleware.ts";
import {
    validateNewRestaurant,
    validateToggleRestaurantStatus,
    validateUpdateRestaurant,
    validateUpdateRestaurantContact,
} from "../middlewares/validateBody.ts";
import restaurantEmployeeRouter from "./restaurantEmployee.routes.ts";
import restaurantMoreInfoRouter from "./restaurantMoreInfo.routes.ts";
import menuRouter from "./menu.routes.ts";

const restaurantRouter = Router();

restaurantRouter.post("/", authentication, validateNewRestaurant, createNewRestaurant);
restaurantRouter.get("/my", authentication, getMyRestaurants);
restaurantRouter.get("/employee/my", authentication, getMyEmployedRestaurants);
restaurantRouter.get("/:id", getRestaurant);
restaurantRouter.patch("/:id", authentication, validateUpdateRestaurant, updateRestaurant);
restaurantRouter.patch(
    "/:id/contact",
    authentication,
    validateUpdateRestaurantContact,
    updateRestaurantContact
);
restaurantRouter.patch(
    "/:id/status",
    authentication,
    validateToggleRestaurantStatus,
    toggleRestaurantStatus
);
restaurantRouter.patch("/:id/deactivate", authentication, deactivateRestaurant);
restaurantRouter.delete("/:id", authentication, deleteRestaurant);

restaurantRouter.use("/:restaurantId/employees", restaurantEmployeeRouter);
restaurantRouter.use("/:restaurantId/tags", restaurantMoreInfoRouter);
restaurantRouter.use("/:restaurantId/menu", menuRouter);

export default restaurantRouter;
