import axios, { AxiosInstance } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert, Platform } from "react-native";

export const API_URL = "http://10.65.230.151:3000/api";

export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

let getClerkTokenInstance: (() => Promise<string | null>) | null = null;
let onAccountSuspendedInstance: (() => Promise<void> | void) | null = null;
let isHandlingSuspension = false;

export const setClerkTokenGetter = (getterFn: () => Promise<string | null>) => {
  getClerkTokenInstance = getterFn;
};

export const setSuspendedAccountHandler = (handlerFn: (() => Promise<void> | void) | null) => {
  onAccountSuspendedInstance = handlerFn;
};

api.interceptors.request.use(
  async (config) => {
    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      if (Platform.OS === "web") {
        if (typeof config.headers.delete === "function") {
          config.headers.delete("Content-Type");
        } else {
          delete config.headers["Content-Type"];
        }
      } else {
        if (typeof config.headers.set === "function") {
          config.headers.set("Content-Type", "multipart/form-data");
        } else {
          config.headers["Content-Type"] = "multipart/form-data";
        }
      }
    }

    try {
      let token = await AsyncStorage.getItem("manual_token");
      if (!token && getClerkTokenInstance) {
        token = await getClerkTokenInstance();
      }

      if (token) {
        if (typeof config.headers.set === "function") {
          config.headers.set("Authorization", `Bearer ${token}`);
        } else {
          config.headers["Authorization"] = `Bearer ${token}`;
        }
      }
    } catch (error) {
      console.error("Failed to intercept and inject auth token:", error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const code = error?.response?.data?.code;
    const message =
      error?.response?.data?.message ||
      "Your account has been suspended. Please contact support.";

    if (status === 403 && code === "ACCOUNT_SUSPENDED" && !isHandlingSuspension) {
      isHandlingSuspension = true;

      try {
        await AsyncStorage.removeItem("manual_token");

        if (onAccountSuspendedInstance) {
          await onAccountSuspendedInstance();
        }

        if (Platform.OS === "web") {
          window.alert(message);
        } else {
          Alert.alert("Account Suspended", message);
        }
      } catch (logoutErr) {
        console.error("Failed to clean up suspended session:", logoutErr);
      } finally {
        // Reset guard shortly after redirect so future logins still show alerts if needed
        setTimeout(() => {
          isHandlingSuspension = false;
        }, 2000);
      }
    }

    return Promise.reject(error);
  }
);



// import axios, { AxiosInstance } from "axios";
// import AsyncStorage from "@react-native-async-storage/async-storage";


//  export const API_URL = "http://10.138.15.151:3000/api"; 

// export const api: AxiosInstance = axios.create({
//   baseURL: API_URL,
//   headers: {
//     "Content-Type": "application/json"
//   }
// });

// let getClerkTokenInstance: (() => Promise<string | null>) | null = null;

// export const setClerkTokenGetter = (getterFn: () => Promise<string | null>) => {
//   getClerkTokenInstance = getterFn;
// };


// api.interceptors.request.use(
//   async (config) => {
//     try {
//       let token = await AsyncStorage.getItem("manual_token");
//       if (!token && getClerkTokenInstance) {
//         token = await getClerkTokenInstance();
//       }

//       if (token) {
        
//         if (typeof config.headers.set === 'function') {
//           config.headers.set('Authorization', `Bearer ${token}`);
//         } else {
//           config.headers['Authorization'] = `Bearer ${token}`;
//         }
//       }
//     } catch (error) {
//       console.error("Failed to intercept and inject auth token:", error);
//     }
//     return config; 
//   },
//   (error) => {
//     return Promise.reject(error);
//   }
// );