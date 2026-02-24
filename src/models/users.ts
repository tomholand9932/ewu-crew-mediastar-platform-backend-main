import mongoose from "mongoose";

const ObjectId = mongoose.SchemaTypes.ObjectId;

// Define User Model Schema
const userSchema = new mongoose.Schema({
    firstName: {type: String},
    lastName: {type: String},
    email: {type: String, required: true},
    phone: {type: String},
    password: {type: String},
    role: {type: String, enum: ['admin', 'user'], default: 'user'},
    userName: {type: String, required: true},
    emailVerified: {type: Boolean},
    isActive: {type: Boolean},
    otp: {type: String},
    otpExpires: {type: Date},
    profileImage: {type: ObjectId, ref: 'files'},
    resetToken: {type: String},
    loginAttempts: {type: Number, default: 0},
    loginAttemptsLockout: {type: Date},
    sessions: [{type: String}]
}, {
    timestamps: true,
    toObject: {virtuals: true},
    toJSON: {virtuals: true}
});

// Define Indexes
userSchema.index({email: 1}, {unique: true});
userSchema.index({createdAt: -1});
userSchema.index({userName: 1}, {unique: true});

// Load Model and assign Schema
export const User: mongoose.Model<any> = mongoose.model('users', userSchema);
