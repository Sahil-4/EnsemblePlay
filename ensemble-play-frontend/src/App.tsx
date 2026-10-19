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

// TEMPORARY Phase 1 verification harness (ui-redesign-plan-27-08.md §10/§9.3).
// Flipped off now that Phase 2's navigation restructure has landed — flip back
// to true (or delete this block + the PrimitiveGallery import) if the primitive
// gallery needs re-checking before primitives are fully composed into real screens.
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
