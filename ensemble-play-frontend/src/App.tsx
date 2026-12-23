import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Toast from "react-native-toast-message";

import AppNavigator from "./navigation/AppNavigator.tsx";
import { SocketProvider } from "./context/SocketContext.tsx";
import PrimitiveGallery from "./dev/PrimitiveGallery.tsx";
import toastConfig from "./components/Toast/toastConfig.tsx";

const styles = StyleSheet.create({
  root: { flex: 1 },
});

// Dev only: set to true to show the primitive gallery instead of the app.
const SHOW_PRIMITIVE_GALLERY = __DEV__ && false;

function App() {
  if (SHOW_PRIMITIVE_GALLERY) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <PrimitiveGallery />
        <Toast config={toastConfig} />
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SocketProvider>
        <AppNavigator />
      </SocketProvider>
      <Toast config={toastConfig} />
    </GestureHandlerRootView>
  );
}

export default App;
