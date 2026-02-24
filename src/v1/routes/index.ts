import {authRoutes} from "./auth";
import {Express} from "express";

export const v1Routes = (app: Express): void => {
    app.use('/v1/auth', authRoutes)
};