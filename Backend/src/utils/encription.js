import crypto from "crypto";
import { ENV } from "../config/env.js";

const ALGORITHM = "aes-256-gcm";

if (!ENV.MESSAGE_ENCRYPTION_KEY || !/^[0-9a-fA-F]{64}$/.test(ENV.MESSAGE_ENCRYPTION_KEY)) {
  throw new Error(
    "Invalid MESSAGE_ENCRYPTION_KEY: must be a 64-character hexadecimal string (32 bytes)."
  );
}

const KEY = Buffer.from(ENV.MESSAGE_ENCRYPTION_KEY, "hex");

export const encryptText = (plainText) => {
  if (typeof plainText !== "string" || plainText.length === 0) return plainText;

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);

  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  // Format: iv(24 hex):authTag(32 hex):encryptedData(hex)
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
};

export const decryptText = (cipherText) => {
  if (typeof cipherText !== "string") return cipherText;

  const parts = cipherText.split(":");
  if (parts.length !== 3) return cipherText;

  const [ivHex, authTagHex, encryptedHex] = parts;
  if (
    ivHex.length !== 24 ||
    authTagHex.length !== 32 ||
    encryptedHex === undefined
  ) {
    return cipherText;
  }

  try {
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    const encrypted = Buffer.from(encryptedHex, "hex");

    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch {
    // Fallback for legacy unencrypted messages that happened to match colon lengths
    return cipherText;
  }
};




// import crypto from "crypto";
// import { ENV } from "../config/env.js";

// const ALGORITHM = "aes-256-gcm";
// const KEY = Buffer.from(ENV.MESSAGE_ENCRYPTION_KEY, "hex"); //  32 bytes (64 hex chars)

// export const encryptText = (plainText) => {
//   if (!plainText) return plainText;

//   const iv = crypto.randomBytes(12);
//   const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);

//   const encrypted = Buffer.concat([
//     cipher.update(plainText, "utf8"),
//     cipher.final(),
//   ]);
//   const authTag = cipher.getAuthTag();

//   // Format: iv:authTag:encryptedData
//   return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
// };

// export const decryptText = (cipherText) => {
//   if (!cipherText || !cipherText.includes(":")) return cipherText;

//   try {
//     const [ivHex, authTagHex, encryptedHex] = cipherText.split(":");
//     if (!ivHex || !authTagHex || !encryptedHex) return cipherText;

//     const iv = Buffer.from(ivHex, "hex");
//     const authTag = Buffer.from(authTagHex, "hex");
//     const encrypted = Buffer.from(encryptedHex, "hex");

//     const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
//     decipher.setAuthTag(authTag);

//     const decrypted = Buffer.concat([
//       decipher.update(encrypted),
//       decipher.final(),
//     ]);

//     return decrypted.toString("utf8");
//   } catch (error) {
//     // Fallback for older unencrypted messages in the database
//     return cipherText;
//   }
// };
