import mongoose from "mongoose";

// Define Files Model Schema
const fileSchema = new mongoose.Schema({
    originalFileName: {type: String},
    fileName: {type: String},
    fileSize: {type: String},
    folderPath: {type: String},
    contentType: {type: String},
    isWaterMarked: {type: Boolean},
}, {
    timestamps: true,
    toObject: {virtuals: true},
    toJSON: {virtuals: true}
});

// Define Indexes
fileSchema.index({originalFileName: 1});
fileSchema.index({fileName: 1}, {unique: true});
fileSchema.index({createdAt: -1});

// Load Model and assign Schema
export const Files: mongoose.Model<any> = mongoose.model('files', fileSchema);
