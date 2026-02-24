import swaggerJSDoc from "swagger-jsdoc";

const options: swaggerJSDoc.Options = {
    swaggerDefinition: {
        openapi: '3.0.3',
        info: {
            title: 'MediaStar API Docs',
            version: '1.0.0',
        },
        servers: [
            {
                url: '/v1',
                description: 'Local Testing',
            }
        ],
        // scheme: ['http', 'https'],
        // consumes: ['application/json'],
        // produces: ['application/json'],
        tags: [
            {
                name: 'Auth',
                description: 'Authentication APIs'
            }
        ]
    },
    apis: ['./src/swagger-docs/*.yaml']
}

export const jsDocs = swaggerJSDoc(options);