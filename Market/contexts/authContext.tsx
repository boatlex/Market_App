import React, { createContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation, UseMutationResult, useQueryClient } from '@tanstack/react-query';
import { useClerk } from '@clerk/expo';
import { User } from '../types';
import {
  api,
  setSuspendedAccountHandler,
  setSessionExpiredHandler,
} from '../lib/api';
import { disconnectSocket } from '../sockets/sockets';

interface AuthContextType {
  user: User | null;
  authToken: string | null;
  isInitializing: boolean;
  registerMutation: UseMutationResult<any, any, any, any>;
  loginMutation: UseMutationResult<any, any, any, any>;
  resetPasswordMutation: UseMutationResult<any, any, any, any>;
  forgotPasswordMutation: UseMutationResult<any, any, string, any>;
  verifyOTPMutation: UseMutationResult<any, any, { email: string; otp: string }, any>;
  logout: () => Promise<void>;
  setOAuthUser: (user: User | null, token: string | null) => Promise<void>;
  updateUser: (updatedFields: Partial<User>) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

const decodeBase64 = (base64: string): string => {
  if (typeof globalThis.atob === 'function') {
    return globalThis.atob(base64);
  }
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let output = '';
  for (let i = 0; i < base64.length; i += 4) {
    const enc1 = chars.indexOf(base64[i]);
    const enc2 = chars.indexOf(base64[i + 1]);
    const enc3 = chars.indexOf(base64[i + 2]);
    const enc4 = chars.indexOf(base64[i + 3]);

    const chr1 = (enc1 << 2) | (enc2 >> 4);
    const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
    const chr3 = ((enc3 & 3) << 6) | enc4;

    output += String.fromCharCode(chr1);
    if (enc3 !== 64 && enc3 !== -1) output += String.fromCharCode(chr2);
    if (enc4 !== 64 && enc4 !== -1) output += String.fromCharCode(chr3);
  }
  return output;
};

const isJwtExpired = (token: string): boolean => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false; // Non-JWT token format, let backend verify
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const decoded = decodeBase64(padded);
    const payload = JSON.parse(decoded);
    if (!payload?.exp) return false;
    // Treat token as expired 30 seconds before exact cutoff
    return Date.now() >= payload.exp * 1000 - 30_000;
  } catch {
    return false;
  }
};


export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  const { signOut } = useClerk();
  const queryClient = useQueryClient();

  // Sync state with AsyncStorage on boot and purge expired 7-day JWTs
  useEffect(() => {
    const loadStoredSession = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('manual_token');
        const storedUser = await AsyncStorage.getItem('user_session');

        if (storedToken && storedUser) {
          if (isJwtExpired(storedToken)) {
            await AsyncStorage.multiRemove(['manual_token', 'user_session']);
            disconnectSocket();
          } else {
            setAuthToken(storedToken);
            setUser(JSON.parse(storedUser));
          }
        }
      } catch (error) {
        console.error('Failed to load user session:', error);
      } finally {
        setIsInitializing(false);
      }
    };
    loadStoredSession();
  }, []);

  // Logout Action clearing all instances (manual + Clerk OAuth + Socket + cached queries)
  const logout = useCallback(async () => {
    try {
      disconnectSocket();
      await AsyncStorage.multiRemove(['manual_token', 'user_session']);
      setAuthToken(null);
      setUser(null);
      queryClient.clear();

      // Also terminate active Clerk session if user signed in via Google/Apple
      await signOut().catch(() => {});
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }, [signOut, queryClient]);

  // Register global 403 ACCOUNT_SUSPENDED & 401 Session Expired handlers with Axios
  useEffect(() => {
    setSuspendedAccountHandler(logout);
    setSessionExpiredHandler(logout);
    return () => {
      setSuspendedAccountHandler(null);
      setSessionExpiredHandler(null);
    };
  }, [logout]);

  // TanStack Query Mutation for Registration
  const registerMutation = useMutation({
    mutationFn: async (userData: any) => {
      const response = await api.post('/auths/register', userData);
      return response.data;
    },
  });

  // TanStack Query Mutation for Manual Login
  const loginMutation = useMutation({
    mutationFn: async (credentials: any) => {
      const response = await api.post('/auths/login-manual', credentials);
      return response.data;
    },
    onSuccess: async (data) => {
      await AsyncStorage.setItem('manual_token', data.token);
      await AsyncStorage.setItem('user_session', JSON.stringify(data.user));

      setAuthToken(data.token);
      setUser(data.user);
    },
  });

  // resetPasswordMutation
  const resetPasswordMutation = useMutation({
    mutationFn: async (resetData: {
      token: string;
      newPassword: string;
      confirmNewPassword: string;
    }) => {
      const response = await api.post('/auths/reset-password', resetData);
      return response.data;
    },
  });

  // forgot password mutation
  const forgotPasswordMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await api.post('/auths/forgot-password', { email });
      return response.data;
    },
  });

  // verifyOTPMutation
  const verifyOTPMutation = useMutation({
    mutationFn: async (otpData: { email: string; otp: string }) => {
      const response = await api.post('/auths/verify-otp', otpData);
      return response.data;
    },
    onSuccess: async (data) => {
      await AsyncStorage.setItem('manual_token', data.token);
      await AsyncStorage.setItem('user_session', JSON.stringify(data.user));

      setAuthToken(data.token);
      setUser(data.user);
    },
  });

  // Handles syncing both dynamic Clerk token and OAuth user to state and disk storage
  const setOAuthUser = async (oauthUser: User | null, oauthToken: string | null) => {
    try {
      if (oauthUser && oauthToken) {
        await AsyncStorage.setItem('manual_token', oauthToken);
        await AsyncStorage.setItem('user_session', JSON.stringify(oauthUser));
        setAuthToken(oauthToken);
        setUser(oauthUser);
      } else {
        disconnectSocket();
        await AsyncStorage.multiRemove(['manual_token', 'user_session']);
        setAuthToken(null);
        setUser(null);
      }
    } catch (error) {
      console.error('Failed to sync OAuth token to AsyncStorage:', error);
    }
  };

  // Updates user in both React state and AsyncStorage so changes persist across app restarts
  const updateUser = async (updatedFields: Partial<User>) => {
    try {
      setUser((prev) => {
        if (!prev) return prev;
        const nextUser = { ...prev, ...updatedFields };
        AsyncStorage.setItem('user_session', JSON.stringify(nextUser)).catch((err) =>
          console.error('Failed to persist updated user session:', err)
        );
        return nextUser;
      });
    } catch (error) {
      console.error('Failed to update user state:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authToken,
        isInitializing,
        registerMutation,
        loginMutation,
        resetPasswordMutation,
        forgotPasswordMutation,
        verifyOTPMutation,
        logout,
        setOAuthUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};



// import React, { createContext, useState, useEffect, ReactNode } from 'react';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import { useMutation, UseMutationResult } from '@tanstack/react-query';
// import { User } from '../types';
// import { api } from '../lib/api';

// interface AuthContextType {
//   user: User | null;
//   authToken: string | null;
//   isInitializing: boolean;
//   registerMutation: UseMutationResult<any, any, any, any>;
//   loginMutation: UseMutationResult<any, any, any, any>;
//   resetPasswordMutation: UseMutationResult<any, any, any, any>;
//   forgotPasswordMutation: UseMutationResult<any, any, string, any>;
//   verifyOTPMutation: UseMutationResult<any, any, { email: string; otp: string }, any>; 
//   logout: () => Promise<void>;
//   setOAuthUser: (user: User | null, token: string | null) => Promise<void>; 
//  updateUser: (updatedFields: Partial<User>) => Promise<void>;
// }

// export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// interface AuthProviderProps {
//   children: ReactNode;
// }

// export const AuthProvider = ({ children }: AuthProviderProps) => {
//   const [user, setUser] = useState<User | null>(null);
//   const [authToken, setAuthToken] = useState<string | null>(null);
//   const [isInitializing, setIsInitializing] = useState<boolean>(true);

//   // Sync state with AsyncStorage on boot
//   useEffect(() => {
//     const loadStoredSession = async () => {
//       try {
//         const storedToken = await AsyncStorage.getItem('manual_token');
//         const storedUser = await AsyncStorage.getItem('user_session');

//         if (storedToken && storedUser) {
//           setAuthToken(storedToken);
//           setUser(JSON.parse(storedUser));
//         }
//       } catch (error) {
//         console.error("Failed to load user session:", error);
//       } finally {
//         setIsInitializing(false);
//       }
//     };
//     loadStoredSession();
//   }, []);

//   // TanStack Query Mutation for Registration
//   const registerMutation = useMutation({
//     mutationFn: async (userData: any) => {
//       const response = await api.post('/auths/register', userData);
//       return response.data;
//     }
//   });

//   // TanStack Query Mutation for Manual Login
//   const loginMutation = useMutation({
//     mutationFn: async (credentials: any) => {
//       const response = await api.post('/auths/login-manual', credentials);
//       return response.data;
//     },
//     onSuccess: async (data) => {
//       await AsyncStorage.setItem('manual_token', data.token);
//       await AsyncStorage.setItem('user_session', JSON.stringify(data.user));

//       setAuthToken(data.token);
//       setUser(data.user);
//     }
//   });

//   // resetPasswordMutation
//   const resetPasswordMutation = useMutation({
//     mutationFn: async (resetData: { token: string; newPassword: string; confirmNewPassword: string }) => {
//       const response = await api.post('/auths/reset-password', resetData);
//       return response.data; 
//     }
//   });

//   // forgot password mutation
//   const forgotPasswordMutation = useMutation({
//     mutationFn: async (email: string) => {
//       const response = await api.post('/auths/forgot-password', { email });
//       return response.data; 
//     }
//   });

//    // verifyOTPMutation
//   const verifyOTPMutation = useMutation({
//     mutationFn: async (otpData: { email: string; otp: string }) => {
//       const response = await api.post('/auths/verify-otp', otpData);
//       return response.data;
//     },
//     onSuccess: async (data) => {
//       await AsyncStorage.setItem('manual_token', data.token);
//       await AsyncStorage.setItem('user_session', JSON.stringify(data.user));

//       setAuthToken(data.token);
//       setUser(data.user);
//     },
//   });


//   // Handles syncing both dynamic Clerk token and OAuth user to state and disk storage
//   const setOAuthUser = async (oauthUser: User | null, oauthToken: string | null) => {
//     try {
//       if (oauthUser && oauthToken) {
//         await AsyncStorage.setItem('manual_token', oauthToken);
//         await AsyncStorage.setItem('user_session', JSON.stringify(oauthUser));
//         setAuthToken(oauthToken);
//         setUser(oauthUser);
//       } else {
//         await AsyncStorage.removeItem('manual_token');
//         await AsyncStorage.removeItem('user_session');
//         setAuthToken(null);
//         setUser(null);
//       }
//     } catch (error) {
//       console.error("Failed to sync OAuth token to AsyncStorage:", error);
//     }
//   };

//     // Updates user in both React state and AsyncStorage so changes persist across app restarts
//   const updateUser = async (updatedFields: Partial<User>) => {
//     try {
//       setUser((prev) => {
//         if (!prev) return prev;
//         const nextUser = { ...prev, ...updatedFields };
//         AsyncStorage.setItem('user_session', JSON.stringify(nextUser)).catch((err) =>
//           console.error('Failed to persist updated user session:', err)
//         );
//         return nextUser;
//       });
//     } catch (error) {
//       console.error('Failed to update user state:', error);
//     }
//   };

//   // Logout Action clearing all instances
//   const logout = async () => {
//     try {
//       await AsyncStorage.removeItem('manual_token');
//       await AsyncStorage.removeItem('user_session');
//       setAuthToken(null);
//       setUser(null);
//     } catch (error) {
//       console.error("Logout failed:", error);
//     }
//   };

//   return (
//     <AuthContext.Provider value={{
//       user,
//       authToken,
//       isInitializing,
//       registerMutation,
//       loginMutation,
//       resetPasswordMutation,
//       forgotPasswordMutation,
//       verifyOTPMutation,
//       logout,
//       setOAuthUser,
//       updateUser

//     }}>
//       {children}
//     </AuthContext.Provider>
//   );
// };

// export const useAuth = () => {
//   const context = React.useContext(AuthContext);
//   if (!context) {
//     throw new Error('useAuth must be used within an AuthProvider');
//   }
//   return context;
// };
