import express, {Express, Request, Response} from "express";
import dotenv from "dotenv";
import cors from "cors"
import compression from "compression"
import {v1Routes} from "./v1/routes";
import {connectDb} from "./connections";
import {rateLimit} from 'express-rate-limit'
import * as helper from './utils/helpers'
import swaggerUi from "swagger-ui-express";
import {jsDocs} from "./swagger-docs/swagger";

dotenv.config();
connectDb();

const app: Express = express();
app.disable('x-powered-by');

app.use(compression({
    level: 9, filter: (req: Request, res: Response) => {
        if (req.headers['x-no-compression']) {
            // don't compress responses with this request header
            return false
        }

        // fallback to standard filter function
        return compression.filter(req, res)
    }
}))
app.use(express.json())
app.use(rateLimit({
    windowMs: 2 * 60 * 1000, // 2 minutes
    limit: 150, // Limit each IP to 100 requests per `window` (here, per 2 minutes).
    standardHeaders: 'draft-7', // draft-6: `RateLimit-*` headers; draft-7: combined `RateLimit` header
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers.
}))

app.use(cors({
    origin: function (origin: any, callback: any) {
        let allowlist = helper.getFrontEndOrigins();
        callback(null, allowlist);
    },
    optionsSuccessStatus: 200,
    methods: ['GET', 'OPTIONS', 'PUT', 'DELETE', 'POST'],
    allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Security-Policy', 'Origin', 'X-Requested-With', 'Content-Type'],
    credentials: true,
    maxAge: 1728000,
}));

app.set('trust proxy', 1);

app.use('/docs', swaggerUi.serve, swaggerUi.setup(jsDocs, {
    swaggerOptions: {
        // docExpansion: "none",
        // jsonEditor: true,
        // defaultModelRendering: 'schema',
        // showRequestHeaders: true
    }
}));

v1Routes(app);

app.get("/", (_req: Request, res: Response) => {
    res.send("API is running....");
});

export default app;
