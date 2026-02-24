import {NextFunction, Request, Response} from "express";
import * as helper from "../../utils/helpers"
import APP_MESSAGES from "../../utils/message"
import {UserService} from "../services";
import {JWTPayload, UserModel} from "../../utils";

export const authorizeAdmin = async (req: Request | any, res: Response, next: NextFunction): Promise<Response | NextFunction | undefined> => {
    if (req.headers['authorization'] || req.headers['x-access-token']) {
        let accessTokenFull: string = req.headers['authorization'] || req.headers['x-access-token'] as string;
        if (accessTokenFull.startsWith('Bearer ')) {
            accessTokenFull = accessTokenFull.slice(7, accessTokenFull.length);
        }
        let decodeData: JWTPayload | string | any;
        try {
            decodeData = await helper.jwtVerify(accessTokenFull) as JWTPayload;
        } catch (e: Error | any) {
            if (req.url === '/logout') {
                next();
                return;
            }
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.UNAUTHORIZED});
        }
        if (!decodeData) {
            if (req.url === '/logout') {
                next();
                return;
            }
            return helper.controllerResult({
                req,
                res,
                result: 'invalid',
                message: APP_MESSAGES.UNAUTHORIZED
            });
        }

        const userData: UserModel = await UserService.getById(decodeData._id, {lean: true});
        if (!userData.sessions?.includes(decodeData.session)) {
            if (req.url === '/logout') {
                next();
                return;
            }
            await UserService.updateData({_id: userData._id}, {sessions: []});
            return helper.controllerResult({
                req,
                res,
                result: 'invalid',
                message: APP_MESSAGES.UNAUTHORIZED
            });
        }

        if (userData && userData.role === 'admin') {
            req.user = userData
            req.userActiveSessoin = decodeData.session;
            next();
        } else {
            if (req.url === '/logout') {
                next();
                return;
            }
            return helper.controllerResult({
                req,
                res,
                result: 'invalid',
                message: APP_MESSAGES.UNAUTHORIZED
            });
        }
    } else {
        return helper.controllerResult({
            req,
            res,
            result: 'invalid',
            message: APP_MESSAGES.AUTH_TOKEN_MISSING
        });
    }
}

export const authorizeUser = async (req: Request | any, res: Response, next: NextFunction): Promise<Response | NextFunction | undefined> => {
    if (req.headers['authorization'] || req.headers['x-access-token']) {
        let accessTokenFull: string = req.headers['authorization'] || req.headers['x-access-token'] as string;
        if (accessTokenFull.startsWith('Bearer ')) {
            accessTokenFull = accessTokenFull.slice(7, accessTokenFull.length);
        }
        let decodeData: JWTPayload | string | any;
        try {
            decodeData = await helper.jwtVerify(accessTokenFull) as JWTPayload;
        } catch (e: Error | any) {
            if (req.url === '/logout') {
                next();
                return;
            }
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.UNAUTHORIZED});
        }
        if (!decodeData) {
            if (req.url === '/logout') {
                next();
                return;
            }
            return helper.controllerResult({
                req,
                res,
                result: 'invalid',
                message: APP_MESSAGES.UNAUTHORIZED
            });
        }

        const userData: UserModel = await UserService.getById(decodeData._id, {lean: true});
        if (!userData.sessions?.includes(decodeData.session)) {
            if (req.url === '/logout') {
                next();
                return;
            }
            await UserService.updateData({_id: userData._id}, {sessions: []});
            return helper.controllerResult({
                req,
                res,
                result: 'invalid',
                message: APP_MESSAGES.UNAUTHORIZED
            });
        }

        if (userData && (userData.role === 'user' || userData.role === 'admin')) {
            if (userData.isActive) {
                req.user = userData
                req.userActiveSessoin = decodeData.session;
                next();
            } else {
                if (req.url === '/logout') {
                    next();
                    return;
                }
                return helper.controllerResult({
                    req,
                    res,
                    result: 'invalid',
                    message: APP_MESSAGES.UNAUTHORIZED
                });
            }
        } else {
            if (req.url === '/logout') {
                next();
                return;
            }
            return helper.controllerResult({
                req,
                res,
                result: 'invalid',
                message: APP_MESSAGES.UNAUTHORIZED
            });
        }
    } else {
        return helper.controllerResult({
            req,
            res,
            result: 'invalid',
            message: APP_MESSAGES.AUTH_TOKEN_MISSING
        });
    }
}