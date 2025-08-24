// hooks/useTheme.ts
import { useColorScheme } from "react-native";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LightColors, DarkColors } from "../constants/Colors";

export type ThemeType = "light" | "dark" | "system";

export function useTheme() {
  const systemScheme = useColorScheme(); // device theme
  const [theme, setTheme] = useState<ThemeType>("system");

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem("app-theme");
      if (saved) setTheme(saved as ThemeType);
    })();
  }, []);

  const applied =
    theme === "system"
      ? systemScheme === "dark"
        ? DarkColors
        : LightColors
      : theme === "dark"
      ? DarkColors
      : LightColors;

  const changeTheme = async (value: ThemeType) => {
    setTheme(value);
    await AsyncStorage.setItem("app-theme", value);
  };

  return { theme, applied, changeTheme };
}
