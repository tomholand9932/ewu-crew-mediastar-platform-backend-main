import {ObjectSchema} from "joi";

export class BaseValidations {
    validateSchema(inputs: any, schema: ObjectSchema): Error | boolean {
        try {
            const {error} = schema.validate(inputs);
            if (error) throw Error(error.details ? error.details[0].message.replace(/['"]+/g, '') : "");
            else return false;
        } catch (error: Error | any) {
            throw error;
        }
    }
}