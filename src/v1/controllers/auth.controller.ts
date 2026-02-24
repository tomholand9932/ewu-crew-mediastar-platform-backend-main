import {Request, Response} from "express";
import * as helper from "../../utils/helpers"
import APP_MESSAGES from "../../utils/message"
import {AwsService, UserService} from "../services";
import {JWT_REMEMBER_TOKEN_EXPIRE_TIME, UserModel} from "../../utils";
import {AuthValidations} from "../validations";

export const login = async (req: Request, res: Response): Promise<Response> => {
    try {
        AuthValidations.login(req);
        let {body: {email, password, remember}} = req;
        let user: UserModel = await UserService.getOne({
            $or: [{email: {$regex: `^${email}$`, $options: 'i'}}, {userName: email}]
        }, {
            lean: true,
            populate: ['profileImage']
        }, 'firstName lastName profileImage email phone role userName emailVerified isActive password loginAttempts loginAttemptsLockout');

        if (!user) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.INVALID_CREDENTIALS});
        }
        if (!user.isActive) {
            return helper.controllerResult({
                req,
                res,
                result: 'invalid',
                message: APP_MESSAGES.USER_BLOCKED
            })
        }
        let accountLocked: Date | undefined | null = user.loginAttemptsLockout;
        let loginAttempts: number = (user.loginAttempts || 0);
        if (accountLocked) {
            if (new Date() >= user.loginAttemptsLockout!) {
                await UserService.updateData({_id: user._id}, {
                    loginAttempts: 0,
                    loginAttemptsLockout: null
                });
                loginAttempts = 0;
                accountLocked = null;
            }
        }
        if (accountLocked) {
            return helper.controllerResult({
                req,
                res,
                result: 'invalid',
                message: APP_MESSAGES.ACCOUNT_LOCKED_FOR_PERIOD
            });
        }
        if (loginAttempts >= 5) {
            await UserService.updateData({_id: user._id}, {
                loginAttemptsLockout: new Date(new Date().getTime() + (60 * 10 * 1000)),
            });
            return helper.controllerResult({
                req,
                res,
                result: 'invalid',
                message: APP_MESSAGES.ACCOUNT_LOCKED_FOR_PERIOD
            });
        }
        const match: boolean = helper.comparePasswordUsingBcrypt(password, user.password!);
        if (!match) {
            await UserService.updateData({_id: user._id}, {loginAttempts: loginAttempts + 1});
            return helper.controllerResult({
                req,
                res,
                result: 'invalid',
                message: APP_MESSAGES.INVALID_CREDENTIALS
            });
        }
        delete user.password;

        // send OTP to user
        let otp = helper.generateOTP();
        if (process.env.NODE_ENV === "local") {
            otp = "111111";
        }
        user.otp = otp;
        const currentTime = new Date();
        const expirationTime = new Date(currentTime.getTime() + 300000);
        user.otpExpires = expirationTime;
        await UserService.updateData({_id: user._id}, {
            otp,
            otpExpires: expirationTime,
            loginAttempts: 0,
            loginAttemptsLockout: null
        }, {
            lean: true,
            getNew: true,
            populate: ['profileImage']
        });
        if (process.env.NODE_ENV !== "local") {
            await AwsService.sendOTP({email: user.email, otp, name: `${user.firstName} ${user.lastName}`});
        }
        return helper.controllerResult({
            req,
            res,
            result: {email: user.email, remember},
            message: APP_MESSAGES.SUCCESS
        });
    } catch (e: Error | any) {
        return helper.controllerResult({req, res, result: e, message: e.message});
    }
}

export const register = async (req: Request, res: Response): Promise<Response> => {
    try {
        AuthValidations.register(req);
        let {body: {email, password, userName, firstName, lastName, phone}} = req;
        let user: UserModel | any = await UserService.getOne({
            email: {
                $regex: `^${email}$`,
                $options: 'i'
            }
        }, {lean: true});

        if (user) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.EMAIL_ALREADY_EXISTS});
        }

        user = await UserService.getOne({userName: userName}, {lean: true});

        if (user) {
            return helper.controllerResult({
                req,
                res,
                result: 'invalid',
                message: APP_MESSAGES.USERNAME_ALREADY_EXISTS
            });
        }
        let passwordHash: string = helper.hashPasswordUsingBcrypt(password)
        user = await UserService.createUser({
            firstName,
            lastName,
            email,
            phone,
            password: passwordHash,
            userName,
        });
        if (!user) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.SIGNUP_FAILED});
        }

        // const token: string = await helper.jwtSign({_id: user._id, role: user.role});
        // const refresh_token: string = await helper.jwtSign({_id: user._id, role: user.role}, true);
        user = user.toObject();
        // user.token = token;
        // user.refresh_token = refresh_token;
        delete user.password;
        let emailToken = await helper.jwtSign({email: user.email}, false, '1h');
        await UserService.updateData({_id: user._id}, {emailToken});
        await AwsService.sendEmailVerificationEmail({
            email: user.email,
            verificationUrl: helper.getFrontEndOrigins(true),
            emailToken,
            name: `${user.firstName} ${user.lastName}`
        });
        return helper.controllerResult({req, res, result: {}, message: APP_MESSAGES.SIGNUP_SUCCESS});
    } catch (e: Error | any) {
        return helper.controllerResult({req, res, result: e, message: e.message});
    }
}

export const forgotPassword = async (req: Request, res: Response): Promise<Response> => {
    try {
        AuthValidations.forgetPassword(req);
        let {body: {email}} = req;
        let user: UserModel | any = await UserService.getOne({
            email: {
                $regex: `^${email}$`,
                $options: 'i'
            }
        }, {lean: true});
        if (!user) {
            return helper.controllerResult({req, res, result: {}, message: APP_MESSAGES.SUCCESS});
        }
        let resetToken = await helper.jwtSign({email: user.email}, false, '1h');
        await UserService.updateData({_id: user._id}, {resetToken});
        await AwsService.sendForgetPasswordEmail({
            email: user.email,
            redirectUrl: helper.getFrontEndOrigins(true),
            resetToken,
            name: `${user.firstName} ${user.lastName}`
        });
        return helper.controllerResult({req, res, result: {}, message: APP_MESSAGES.SUCCESS});
    } catch (e: Error | any) {
        return helper.controllerResult({req, res, result: e, message: e.message});
    }
}

export const verifyOTP = async (req: Request, res: Response): Promise<Response> => {
    try {
        AuthValidations.verifyOTP(req);
        let {body: {otp, email, remember}} = req;
        let user: UserModel | any = await UserService.getOne({email: email}, {lean: true, populate: ['profileImage']});
        if (!user) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.USER_NOT_FOUND});
        }
        if (new Date() >= user.otpExpires) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.OTP_EXPIRED});
        }
        if (user.otp !== otp) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.INVALID_OTP});
        }
        //make email verified
        let userSessions = user.sessions || [];
        let sessionString = helper.getRandomString();
        userSessions.push(sessionString);
        user = await UserService.updateData({_id: user._id}, {
            emailVerified: true,
            otp: null,
            otpExpires: null,
            sessions: userSessions
        }, {lean: true, getNew: true, populate: ['profileImage']});
        delete user.password;
        delete user.otp;
        delete user.otpExpires;
        delete user.sessions;
        user.token = await helper.jwtSign({
            _id: user._id,
            role: user.role,
            session: sessionString
        }, remember, user.role === 'admin' ? JWT_REMEMBER_TOKEN_EXPIRE_TIME : '')
        return helper.controllerResult({req, res, result: user, message: APP_MESSAGES.SUCCESS});
    } catch (e: Error | any) {
        return helper.controllerResult({req, res, result: e, message: e.message});
    }
}

export const resendOTP = async (req: Request, res: Response): Promise<Response> => {
    try {
        AuthValidations.resendOTP(req);
        let {body: {email}} = req;
        let user: UserModel | any = await UserService.getOne({email: email}, {lean: true});
        if (!user) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.USER_NOT_FOUND});
        }
        let otp = helper.generateOTP();
        if (process.env.NODE_ENV === "local") {
            otp = "111111";
        }
        const currentTime = new Date();
        const expirationTime = new Date(currentTime.getTime() + 300000);
        user.otp = otp;
        user.otpExpires = expirationTime;
        await UserService.updateData({_id: user._id}, {otp, otpExpires: expirationTime}, {
            lean: true,
            getNew: true,
            populate: ['profileImage']
        });
        if (process.env.NODE_ENV !== "local") {
            await AwsService.sendOTP({email: user.email, otp, name: `${user.firstName} ${user.lastName}`});
        }
        delete user.otp;
        delete user.password;
        return helper.controllerResult({req, res, result: {}, message: APP_MESSAGES.SUCCESS});
    } catch (e: Error | any) {
        return helper.controllerResult({req, res, result: e, message: e.message});
    }
}

export const verifyEmailLink = async (req: Request, res: Response): Promise<Response> => {
    try {
        AuthValidations.verifyEmailLink(req);
        let {body: {emailToken}} = req;
        try {
            let {email} = await helper.jwtVerify(emailToken);
            let user: UserModel | any = await UserService.getOne({email}, {lean: true});
            if (!user) {
                return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.USER_NOT_FOUND});
            }
            if (user.emailVerified) {
                return helper.controllerResult({req, res, result: user, message: APP_MESSAGES.EMAIL_ALREADY_VERIFIED});
            }
            user = await UserService.updateData({_id: user._id}, {emailVerified: true}, {lean: true, getNew: true});
            return helper.controllerResult({
                req,
                res,
                result: {emailVerified: user.emailVerified},
                message: APP_MESSAGES.SUCCESS
            });
        } catch (e: Error | any) {
            return helper.controllerResult({req, res, result: e, message: e.message});
        }
    } catch (e: Error | any) {
        return helper.controllerResult({req, res, result: e, message: e.message});
    }
}

export const verifyEmail = async (req: Request, res: Response): Promise<Response> => {
    try {
        AuthValidations.verifyEmail(req);
        let {body: {email}} = req;
        let user: UserModel | any = await UserService.getOne({
            email: {
                $regex: `^${email}$`,
                $options: 'i'
            }
        }, {lean: true});
        if (!user) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.USER_NOT_FOUND});
        }
        if (user.emailVerified) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.EMAIL_ALREADY_VERIFIED});
        }
        let emailToken = await helper.jwtSign({email: user.email}, false, '1h');
        await UserService.updateData({_id: user._id}, {emailToken});
        await AwsService.sendEmailVerificationEmail({
            email: user.email,
            verificationUrl: helper.getFrontEndOrigins(true),
            emailToken,
            name: `${user.firstName} ${user.lastName}`
        });
        return helper.controllerResult({req, res, result: {}, message: APP_MESSAGES.SUCCESS});
    } catch (e: Error | any) {
        return helper.controllerResult({req, res, result: e, message: e.message});
    }
}

export const resetPassword = async (req: Request, res: Response): Promise<Response> => {
    try {
        AuthValidations.resetPassword(req);
        let {body: {password, resetToken}} = req;
        let decodedValue;
        try {
            decodedValue = await helper.jwtVerify(resetToken);
        } catch (e: Error | any) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.INVALID_LINK});
        }
        if (!decodedValue) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.INVALID_LINK});
        }
        let user: UserModel | any = await UserService.getOne({email: decodedValue.email}, {lean: true});
        if (!user) {
            return helper.controllerResult({req, res, result: 'invalid', message: APP_MESSAGES.USER_NOT_FOUND});
        }
        await UserService.updateData({_id: user._id}, {password: helper.hashPasswordUsingBcrypt(password)}, {lean: true});
        return helper.controllerResult({req, res, result: {}, message: APP_MESSAGES.SUCCESS});
    } catch (e: Error | any) {
        return helper.controllerResult({req, res, result: e, message: e.message});
    }
}

export const logout = async (req: Request | any, res: Response): Promise<Response> => {
    try {
        if (req.user) {
            let user: UserModel | any = await UserService.getOne({_id: req.user._id}, {lean: true});
            if (!user) {
                return helper.controllerResult({req, res, result: {}, message: APP_MESSAGES.SUCCESS});
            }
            let sessions = user.sessions.filter((session: string) => session !== req.userActiveSessoin);
            await UserService.updateData({_id: req.user._id}, {sessions: sessions});
        }
        return helper.controllerResult({req, res, result: {}, message: APP_MESSAGES.SUCCESS});
    } catch (e: Error | any) {
        return helper.controllerResult({req, res, result: {}, message: APP_MESSAGES.SUCCESS});
    }
}