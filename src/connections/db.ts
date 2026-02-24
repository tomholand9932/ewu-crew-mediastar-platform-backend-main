import * as mongoose from "mongoose";

let conn: mongoose.Mongoose | null = null;

export const connectDb = async function () {
    if (conn === null) {
        // @ts-ignore
        conn = await mongoose.connect(process.env.MONGO_URI as string, {
            serverSelectionTimeoutMS: 5000,
            zlibCompressionLevel: 9
        })
    }

    return conn;
}