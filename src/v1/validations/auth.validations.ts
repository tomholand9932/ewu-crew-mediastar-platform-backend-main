import {BaseValidations} from "./base.validations";
import {Request} from "express";
import joi, {ObjectSchema} from "joi"

class Validations extends BaseValidations {
    constructor() {
        super();
    }

    login(req: Request): Error | boolean {
        let schema: ObjectSchema = joi.object().keys({
            email: joi.string().required(),
            password: joi.string().required(),
            remember: joi.boolean().required()
        });
        return this.validateSchema(req.body, schema);
    }

    register(req: Request): Error | boolean {
        let schema: ObjectSchema = joi.object().keys({
            firstName: joi.string().optional().regex(/^[A-Za-z0-9 _-]*$/, {invert: false}).allow(''),
            lastName: joi.string().optional().regex(/^[A-Za-z0-9 _-]*$/, {invert: false}).allow('').messages({
                "string.pattern.base": "Please enter a valid last name"
            }),
            phone: joi.string().optional().allow(''),
            email: joi.string().regex(/^[a-zA-z0-9._%+-]+@[a-zA-z0-9.-]+\.[a-zA-z]{2,4}$/).lowercase().messages({
                "string.pattern.base": "Please enter a valid Email address"
            }).required(),
            password: joi.string().required().regex(/^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^*-]).{8,}$/).messages({
                "string.pattern.base": "Password must contain at least 8 characters, 1 lower case character, 1 upper case charter, 1 digit and one of the special charter [#?!@$%^*-]"
            }),
            userName: joi.string().required().regex(/^[A-Za-z0-9 _-]*$/, {invert: false}).messages({
                "string.pattern.base": "Please enter a valid user name"
            })
        });
        return this.validateSchema(req.body, schema);
    }

    forgetPassword(req: Request): Error | boolean {
        let schema: ObjectSchema = joi.object().keys({
            email: joi.string().regex(/^[a-zA-z0-9._%+-]+@[a-zA-z0-9.-]+\.[a-zA-z]{2,4}$/).lowercase().messages({
                "string.pattern.base": "Invalid credentials"
            }).required()
        });
        return this.validateSchema(req.body, schema);
    }

    verifyEmail(req: Request): Error | boolean {
        let schema: ObjectSchema = joi.object().keys({
            email: joi.string().regex(/^[a-zA-z0-9._%+-]+@[a-zA-z0-9.-]+\.[a-zA-z]{2,4}$/).lowercase().messages({
                "string.pattern.base": "Invalid email"
            }).required()
        });
        return this.validateSchema(req.body, schema);
    }

    verifyEmailLink(req: Request): Error | boolean {
        let schema: ObjectSchema = joi.object().keys({
            emailToken: joi.string().required()
        });
        return this.validateSchema(req.body, schema);
    }

    resetPassword(req: Request): Error | boolean {
        let schema: ObjectSchema = joi.object().keys({
            password: joi.string().required(),
            resetToken: joi.string().required()
        });
        return this.validateSchema(req.body, schema);
    }

    verifyOTP(req: Request): Error | boolean {
        let schema: ObjectSchema = joi.object().keys({
            otp: joi.string().required().max(6),
            email: joi.string().required(),
            remember: joi.boolean().optional(),
        });
        return this.validateSchema(req.body, schema);
    }

    resendOTP(req: Request): Error | boolean {
        let schema: ObjectSchema = joi.object().keys({
            email: joi.string().required()
        });
        return this.validateSchema(req.body, schema);
    }
}

export const AuthValidations = new Validations();