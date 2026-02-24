import {User} from '../../models';
import {BaseService} from "./base.service";
import {UserModel} from "../../utils";

class Service extends BaseService {
    constructor() {
        super(User);
    }

    async createUser(payload: UserModel) {
        let userData: UserModel = {
            firstName: payload.firstName,
            lastName: payload.lastName,
            email: payload.email,
            phone: payload.phone,
            password: payload.password,
            role: 'user',
            userName: payload.userName,
            emailVerified: false,
            isActive: true,
            profileImage: null
        }
        return await this.createData(userData, {getNew: true, lean: true});
    }
}

export const UserService = new Service();