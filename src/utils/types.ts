import {JwtPayload} from "jsonwebtoken";
import {PopulateOptions, SortOrder} from "mongoose";
import {Readable} from "stream";

export type DbGetOptions = {
    count?: boolean,
    singleResult?: boolean,
    sort?: string | { [key: string]: SortOrder | { $meta: any } } | [string, SortOrder][] | undefined | null,
    paging?: {
        limit?: number,
        page?: number
    },
    lean?: boolean,
    populate?: string | string[] | PopulateOptions | PopulateOptions[] | any,
    limit?: number,
    distinct?: boolean,
    distinctField?: string
}

export type DbSaveOptions = {
    lean?: boolean,
    getNew?: boolean
    set?: boolean,
    pull?: boolean
    push?: boolean
    pop?: boolean
    upsert?: boolean
    ignoreUpdateKey?: boolean,
    populate?: string | string[] | PopulateOptions | PopulateOptions[] | any,
    updateMany?: boolean
}

export interface JWTPayload extends JwtPayload {
    _id?: string,
    role?: string
}

export type S3UploadParams = {
    Bucket: string
    Key: string
    Expires: number
    ContentType: string
    CacheControl: string
}

export type FilesModel = {
    _id?: string,
    originalFileName?: string,
    fileName?: string,
    fileSize?: string,
    folderPath?: string,
    isWaterMarked?: boolean,
    contentType?: string,
    createdAt?: string,
    updatedAt?: string
}

export type UserModel = {
    _id?: string,
    firstName?: string
    lastName?: string
    email?: string
    phone?: string
    password?: string
    role?: string
    userName?: string
    emailVerified?: boolean
    isActive?: boolean
    otp?: string
    otpExpires?: Date
    profileImage?: string | FilesModel | null,
    token?: string,
    refresh_token?: string,
    loginAttempts?: number
    loginAttemptsLockout?: Date
    sessions?: string[]
}