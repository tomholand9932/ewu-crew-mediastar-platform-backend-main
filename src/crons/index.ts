import cron from 'node-cron';
import dotenv from "dotenv";

dotenv.config();
import {connectDb} from "../connections";

connectDb().then(() => {
    // cron.schedule('*/1 * * * *', async () => {
    cron.schedule('0 0 * * *', async () => {
        console.log('CRON OPERATIONS STARTED');

        console.log('CRON OPERATIONS COMPLETED');
    })
})

console.log('CRON STARTED');