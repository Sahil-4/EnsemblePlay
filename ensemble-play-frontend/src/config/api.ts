import { Platform } from "react-native";

const API_URL = Platform.select({
  android: "http://10.0.2.2:8000",
  default: "http://localhost:8000",
});

export { API_URL };
