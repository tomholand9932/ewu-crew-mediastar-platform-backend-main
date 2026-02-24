import http, {Server} from "http";
import app from "./app"

const PORT: number = parseInt((process.env.PORT || 5000).toString());
const httpServer: Server = http.createServer(app)

httpServer.listen(PORT, () => {
    console.log(`server started on port: ${PORT}`)
})
