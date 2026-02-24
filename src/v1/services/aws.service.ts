import aws from "aws-sdk";
import {
    FilesModel,
    S3UploadParams
} from "../../utils";
import path from "path";
import fs from "fs";
import * as helper from "../../utils/helpers"

class Service {
    getS3(): aws.S3 {
        aws.config.update({
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
            accessKeyId: process.env.S3_ACCESS_KEY_ID,
            region: process.env.S3_BUCKET_REGION
        })
        return new aws.S3({signatureVersion: "v4", useAccelerateEndpoint: process.env.NODE_ENV !== "local"});
    }

    getSES(): aws.SES {
        aws.config.update({
            secretAccessKey: process.env.SES_SECRET_ACCESS_KEY,
            accessKeyId: process.env.SES_ACCESS_KEY_ID,
            region: process.env.SES_REGION
        })
        return new aws.SES({apiVersion: "2010-12-01"});
    }

    async getSignedUrlForUpload(params: S3UploadParams): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this.getS3().getSignedUrl('putObject', params, function (err: Error | any, url: string) {
                if (err) {
                    reject(err)
                } else {
                    resolve(url)
                }
            })
        })
    }

    async getSignedUrlForDownload(params: any): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            this.getS3().getSignedUrl('getObject', params, function (err: Error | any, url: string) {
                if (err) {
                    reject(err)
                } else {
                    resolve(url)
                }
            })
        })
    }

    async deleteUploadedFiles(params: FilesModel[]): Promise<any> {
        try {
            let buildObject: any = {
                Bucket: process.env.S3_BUCKET_NAME,
                Delete: {
                    Objects: params.map((p: FilesModel) => ({Key: `${p.folderPath}${p.fileName}`})),
                    Quiet: true
                }
            }
            await new Promise((resolve, reject) => {
                this.getS3().deleteObjects(buildObject, function (err: Error | any, data: aws.S3.Types.DeleteObjectOutput) {
                    if (err) {
                        reject(err)
                    } else {
                        resolve(data)
                    }
                })
            })
        } catch (e) {
            console.error(e);
        }
    }

    async sendForgetPasswordEmail(params: any): Promise<aws.SES.Types.SendEmailResponse> {
        let html: any = fs.readFileSync(path.resolve(process.cwd(), './src/public/email-templates/forgot-password.html'), {encoding: 'UTF-8' as any});
        let words: any = [
            {
                key: '{{resetLink}}',
                value: `${params.redirectUrl}/auth/reset-password?token=${params.resetToken}`
            },
            {
                key: '{{name}}',
                value: params.name
            }
        ];
        html = helper.replaceAllWords(html, words);
        let emailBody: any = {
            Destination: {
                ToAddresses: Array.isArray(params.email) ? params.email : [params.email]
            },
            Message: {
                Body: {
                    Html: {
                        Charset: "UTF-8",
                        Data: html
                    },
                },
                Subject: {
                    Charset: "UTF-8",
                    Data: "Reset Password",
                },
            },
            Source: process.env.SES_FROM_EMAIL,
            ReplyToAddresses: [process.env.SES_FROM_EMAIL]
        };
        return this.getSES().sendEmail(emailBody).promise();
    }

    async sendOTP(params: any): Promise<aws.SES.Types.SendEmailResponse> {
        let html: any = fs.readFileSync(path.resolve(process.cwd(), './src/public/email-templates/2fa-verification.html'), {encoding: 'UTF-8' as any});
        let words: any = [
            {
                key: '{{code}}',
                value: `${params.otp}`
            }
        ];
        html = helper.replaceAllWords(html, words);
        let emailBody: any = {
            Destination: {
                ToAddresses: Array.isArray(params.email) ? params.email : [params.email]
            },
            Message: {
                Body: {
                    Html: {
                        Charset: "UTF-8",
                        Data: html
                    },
                },
                Subject: {
                    Charset: "UTF-8",
                    Data: "Foia Vault 2FA Authentication",
                },
            },
            Source: process.env.SES_FROM_EMAIL,
            ReplyToAddresses: [process.env.SES_FROM_EMAIL]
        };
        return this.getSES().sendEmail(emailBody).promise();
    }

    async sendEmailNotificationToSubscribers(params: any): Promise<aws.SES.Types.SendEmailResponse> {
        let html: any = fs.readFileSync(path.resolve(process.cwd(), './src/public/email-templates/new-content.html'), {encoding: 'UTF-8' as any});
        let words: any = [
            {
                key: '{{contentLink}}',
                value: `${params.contentUrl}`
            },
            {
                key: '{{name}}',
                value: params.name
            },
            {
                key: '{{contentTitle}}',
                value: params.contentTitle
            }
        ];
        html = helper.replaceAllWords(html, words);
        let emailBody: any = {
            Destination: {
                ToAddresses: Array.isArray(params.email) ? params.email : [params.email]
            },
            Message: {
                Body: {
                    Html: {
                        Charset: "UTF-8",
                        Data: html
                    },
                },
                Subject: {
                    Charset: "UTF-8",
                    Data: "New Content Notification",
                },
            },
            Source: process.env.SES_FROM_EMAIL,
            ReplyToAddresses: [process.env.SES_FROM_EMAIL]
        };
        return this.getSES().sendEmail(emailBody).promise();
    }

    async sendEmailVerificationEmail(params: any): Promise<aws.SES.Types.SendEmailResponse> {
        let html: any = fs.readFileSync(path.resolve(process.cwd(), './src/public/email-templates/email-verification.html'), {encoding: 'UTF-8' as any});
        let words: any = [
            {
                key: '{{verificationLink}}',
                value: `${params.verificationUrl}/auth/verify-email?token=${params.emailToken}`
            },
            {
                key: '{{name}}',
                value: params.name
            }
        ];
        html = helper.replaceAllWords(html, words);
        let emailBody: any = {
            Destination: {
                ToAddresses: Array.isArray(params.email) ? params.email : [params.email]
            },
            Message: {
                Body: {
                    Html: {
                        Charset: "UTF-8",
                        Data: html
                    },
                },
                Subject: {
                    Charset: "UTF-8",
                    Data: "Email Verification",
                },
            },
            Source: process.env.SES_FROM_EMAIL,
            ReplyToAddresses: [process.env.SES_FROM_EMAIL]
        };
        return this.getSES().sendEmail(emailBody).promise();
    }
}

export const AwsService = new Service();