import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import AppNavigator from "./navigation/AppNavigator.tsx";
import { SocketProvider } from "./context/SocketContext.tsx";

const styles = StyleSheet.create({
  root: { flex: 1 },
});

function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SocketProvider>
        <AppNavigator />
      </SocketProvider>
    </GestureHandlerRootView>
  );
}

export default App;
