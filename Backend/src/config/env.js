import dotenv from "dotenv";
dotenv.config({ quiet: true });

export const ENV = {
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    DB_URL: process.env.DB_URL,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    EMAIL_USER: process.env.EMAIL_USER,
    EMAIL_PASS: process.env.EMAIL_PASS,
    JWT_SECRET: process.env.JWT_SECRET, 
    CLERK_PUBLISHABLE_KEY: process.env.CLERK_PUBLISHABLE_KEY,
    CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
    
    
    IS_VERCEL:process.env.VERCEL ? true : false, 

    MESSAGE_ENCRYPTION_KEY:process.env.MESSAGE_ENCRYPTION_KEY,
    PAYSTACK_SECRET_KEY:process.env.PAYSTACK_SECRET_KEY,
    PAYSTACK_CALLBACK_URL:process.env.PAYSTACK_CALLBACK_URL,
    APP_DEEP_LINK_BASE:process.env.APP_DEEP_LINK_BASE,
};

