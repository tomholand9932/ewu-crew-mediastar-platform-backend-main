import {Request, Response} from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {JWTPayload} from "./types";
import {JWT_REMEMBER_TOKEN_EXPIRE_TIME, JWT_TOKEN_EXPIRE_TIME, PASSWORD_ENCRYPT_ROUNDS} from "./consts";
import axios from "axios";
import slugify from "slugify";

let cache: any = {};

export const controllerResult = ({
                                     req,
                                     res,
                                     result,
                                     message
                                 }: { req: Request, res: Response, result: any, message: string }): Response => {
    if (result instanceof Error) {
        return res.status(500).json({
            status: false,
            message: "Error: " + (message || result.message),
            error: result
        });
    } else if (!result) {
        if (req.method === 'GET' || req.method === 'DELETE') {
            return res.status(404).json({});
        } else {
            return res.status(422).json({});
        }
    } else {
        if (result === 'invalid') {
            return res.status(400).json({
                status: false,
                ...(message ? {message: message} : {})
            });
        }
        return res.status(200).json({
            status: true,
            ...(message ? {message: message} : {}),
            data: result
        });
    }
}


export const comparePasswordUsingBcrypt = (pass: string, hash: string): boolean => {
    return bcrypt.compareSync(pass, hash);
}

export const hashPasswordUsingBcrypt = (plainTextPassword: string): string => {
    return bcrypt.hashSync(plainTextPassword, PASSWORD_ENCRYPT_ROUNDS);
}

export const jwtSign = async (payload: JWTPayload, isRemember: boolean = false, expireTime: string = ''): Promise<string> => {
    try {
        let expire = JWT_TOKEN_EXPIRE_TIME;
        if (isRemember) {
            expire = JWT_REMEMBER_TOKEN_EXPIRE_TIME;
        }
        if (expireTime) {
            expire = expireTime;
        }
        return jwt.sign(payload, process.env.JWT_SECRET as string, {expiresIn: expire});
    } catch (error) {
        throw error;
    }
}

export const jwtVerify = async (token: string): Promise<JWTPayload | string | any> => {
    try {
        return await jwt.verify(token, process.env.JWT_SECRET as string);
    } catch (error) {
        throw error;
    }
}

export const replaceAllWords = (html: string, words: any): string => {
    words.forEach((word: any) => {
        html = html.replaceAll(word.key, word.value);
    })
    return html;
}

export const getRandomFileName = (): string => {
    let file: string = '';
    const characters: string = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 30; i++) {
        file += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return file;
}

export const convertStringToSnakeCase = (string: string) => {
    return string.charAt(0).toLowerCase() + string.slice(1) // Lowercase the first character
        .replace(/\W+/g, " ") // Remove all excess white space and replace & , . etc.
        .replace(/([a-z])([A-Z])([a-z])/g, "$1 $2$3") // Put a space at the position of a camelCase -> camel Case
        .split(/\B(?=[A-Z]{2,})/) // Now split the multi-uppercases customerID -> customer,ID
        .join(' ') // And join back with spaces.
        .split(' ') // Split all the spaces again, this time we're fully converted
        .join('_') // And finally snake_case things up
        .toLowerCase() // With a nice lower case
}

export const generateOTP = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

export const getFrontEndOrigins = (onlySingleString: boolean = false): string | string[] => {
    let domain: string = process.env.FRONTEND_URL!;
    let allowlist = [];
    if (process.env.NODE_ENV === "local") {
        allowlist.push(`http://${domain}`);
    } else {
        allowlist.push(`https://${domain}`);
        allowlist.push(`https://www.${domain}`);
    }
    if (onlySingleString) {
        return allowlist[0];
    }
    return allowlist;
}

export const getBackendEndOrigins = (onlySingleString: boolean = false): string | string[] => {
    let domain: string = process.env.BACKEND_URL!;
    let allowlist = [];
    if (process.env.NODE_ENV === "local") {
        allowlist.push(`http://${domain}`);
    } else {
        allowlist.push(`https://${domain}`);
        allowlist.push(`https://www.${domain}`);
    }
    if (onlySingleString) {
        return allowlist[0];
    }
    return allowlist;
}

export const validateCaptcha = async (token: string): Promise<boolean> => {
    let response = await axios.get(`https://www.google.com/recaptcha/api/siteverify?secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${token}`);
    return !!response.data.success;
}

export const getRandomString = (): string => {
    let sessionString = '';
    const characters: string = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 30; i++) {
        sessionString += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return sessionString;
}

export const updateCache = (key: string, valueKey: string, value: string) => {
    if (!cache[key]) {
        cache[key] = {}
    }
    cache[key][valueKey] = value;
}

export const deleteCache = (key: string, valueKey: string) => {
    if (!cache[key]) {
        cache[key] = {}
    }
    delete cache[key][valueKey];
}

export const getCache = (key: string = ''): any => {
    if (key) {
        return cache[key];
    }
    return cache;
}

export const generateSlug = async (modelService: any, value: string, count: number = 0): Promise<string> => {
    value = value.replace(/[`~!@#$%^&*()_\-+=\[\]{};:'"\\|\/,.<>?\s]/g, ' ');
    let slug = slugify(value, {lower: true}) + (count > 0 ? (("-") + count) : '')
    let contentData = await modelService.getOne({slug});
    if (!contentData) {
        return slug;
    }
    count = count + Math.floor(Math.random() * (1000));
    return await generateSlug(modelService, value, count)
}