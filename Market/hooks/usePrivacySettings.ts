import { useEffect, useState } from "react";
import { Alert, Platform } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useAuth } from "../contexts/authContext";
import { UserPrivacySettings } from "../types";

export const DEFAULT_PRIVACY_SETTINGS: UserPrivacySettings = {
  showEmailAddress: false,
  showOnlineStatus: true,
  allowDirectMessages: true,
};

export const usePrivacySettings = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [prefs, setPrefs] = useState<UserPrivacySettings>({
    ...DEFAULT_PRIVACY_SETTINGS,
    ...(user?.privacySettings || {}),
  });

  useEffect(() => {
    if (user?.privacySettings) {
      setPrefs({
        ...DEFAULT_PRIVACY_SETTINGS,
        ...user.privacySettings,
      });
    }
  }, [user?.privacySettings]);

  const updatePrivacyMutation = useMutation({
    mutationFn: async (partialUpdate: Partial<UserPrivacySettings>) => {
      const response = await api.patch("/users/privacy-settings", partialUpdate);
      return response.data as {
        success: boolean;
        privacySettings: UserPrivacySettings;
      };
    },
    onSuccess: (data) => {
      if (data?.privacySettings) {
        setPrefs({
          ...DEFAULT_PRIVACY_SETTINGS,
          ...data.privacySettings,
        });
      }
      queryClient.invalidateQueries({ queryKey: ["auth-user"] });
    },
  });

  const togglePref = (key: keyof UserPrivacySettings) => {
    const previousPrefs = { ...prefs };
    const nextValue = !prefs[key];

    // Optimistic UI update
    setPrefs((prev) => ({ ...prev, [key]: nextValue }));

    updatePrivacyMutation.mutate(
      { [key]: nextValue },
      {
        onError: (error: any) => {
          setPrefs(previousPrefs);
          const msg =
            error?.response?.data?.message ||
            "Could not update privacy setting. Please try again.";
          Platform.OS === "web"
            ? window.alert(msg)
            : Alert.alert("Update Failed", msg);
        },
      }
    );
  };

  return {
    prefs,
    togglePref,
    isUpdating: updatePrivacyMutation.isPending,
  };
};

export default usePrivacySettings;
