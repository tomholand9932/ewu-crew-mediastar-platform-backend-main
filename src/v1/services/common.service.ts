import {DbGetOptions, DbSaveOptions} from "../../utils";
import mongoose from "mongoose";

class Service {
    public async getById(model: any, id: string, options: DbGetOptions, field: string | null = null) {
        if (!options) options = {};
        options.singleResult = true;
        return await this.list(model, {_id: id}, options, field);
    }

    public async getOne(model: any, params: any, options: DbGetOptions, fields: string | null) {
        if (!options) options = {};
        options.singleResult = true;
        return await this.list(model, params, options, fields);
    }

    public async getCount(model: any, params: any, options: DbGetOptions) {
        if (!options) options = {};
        return await this.list(model, params, {count: true, ...options});
    }

    public async getDistinct(model: any, params: any, options: DbGetOptions) {
        if (!options) options = {};
        return await this.list(model, params, {distinct: true, ...options});
    }

    public async list(model: any, params: any, options: DbGetOptions, fields: string | null = null) {
        if (!options) options = {};
        const {count, singleResult, sort, paging, lean, populate, limit, distinct, distinctField} = options;
        let result = null;
        if (params.hasOwnProperty('_id') && typeof params._id === 'string') {
            params._id = new mongoose.Types.ObjectId(params._id)
        }
        if (singleResult) {
            result = (model as mongoose.Model<any>).findOne(params);
        } else if (count) {
            result = (model as mongoose.Model<any>).countDocuments(params);
        } else if (distinct) {
            result = (model as mongoose.Model<any>).distinct(distinctField!, params);
        } else {
            result = (model as mongoose.Model<any>).find(params);
        }
        if (fields) {
            result = result.select(fields);
        }
        if (limit) {
            result = result.limit(limit);
        }
        if (paging) {
            result = result.limit(paging.limit!).skip(paging.page! * paging.limit!);
        }
        if (sort) {
            result = result.sort(sort);
        }
        if (lean) {
            result = result.lean();
        }
        if (populate) {
            result = result.populate(populate)
        }
        return await result;
    }

    public async save(model: any, filter: any, updatedFields: any, options: DbSaveOptions) {
        if (!options) options = {};
        let result;
        let {
            lean,
            getNew,
            set = true,
            pull = false,
            push = false,
            pop = false,
            upsert,
            ignoreUpdateKey,
            populate,
            updateMany = false
        } = options;
        let updateKey = '$set';
        if (!set && pull) {
            updateKey = '$pull';
        }
        if (!set && push) {
            updateKey = '$push';
        }
        if (!set && pop) {
            updateKey = '$pop';
        }

        let data = {};
        if (ignoreUpdateKey) {
            data = updatedFields
        } else {
            data = {[updateKey]: updatedFields};
        }

        if (filter) {
            if (updateMany) {
                result = await (model as mongoose.Model<any>).updateMany(filter, data, {
                    new: getNew,
                    lean: lean,
                    upsert: upsert,
                    populate
                });
            } else {
                result = await (model as mongoose.Model<any>).findOneAndUpdate(filter, data, {
                    new: getNew,
                    lean: lean,
                    upsert: upsert,
                    populate
                });
            }
        } else {
            result = await (model as mongoose.Model<any>).create(updatedFields);
        }
        return result;
    }

    public async destroy(model: any, params: any) {
        return (model as mongoose.Model<any>).findOneAndDelete(params);
    }

    public async delete(model: any, params: any) {
        return (model as mongoose.Model<any>).deleteMany(params);
    }
}

export const CommonService = new Service();