import axios, { AxiosInstance } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

export const API_URL = "http://10.138.15.151:3000/api";

export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

let getClerkTokenInstance: (() => Promise<string | null>) | null = null;

export const setClerkTokenGetter = (getterFn: () => Promise<string | null>) => {
  getClerkTokenInstance = getterFn;
};

api.interceptors.request.use(
  async (config) => {
    // Let the browser set the exact multipart/form-data boundary when sending FormData on web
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