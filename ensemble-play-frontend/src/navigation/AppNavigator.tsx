import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { LinkingOptions, NavigationContainer } from "@react-navigation/native";
import Splash from "../screens/Splash";
import Profile from "../screens/Profile";
import Home from "../screens/Home";
import JoinRoom from "../screens/JoinRoom";
import SetSource from "../screens/SetSource";
import SyncStatus from "../screens/SyncStatus";
import Room from "../screens/Room";
import { RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ["ensembleplay://"],
  config: {
    screens: {
      Home: "home",
      Room: {
        path: "room/:roomId",
        parse: {
          roomId: (roomId: string) => roomId,
        },
      },
    },
  },
};

const AppNavigator = () => {
  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          // Full screen in Room is the only landscape state (`useFullScreen`).
          orientation: "portrait_up",
        }}
      >
        <Stack.Screen name="Splash" component={Splash} />
        <Stack.Screen name="Profile" component={Profile} />
        <Stack.Screen name="Home" component={Home} />
        <Stack.Screen
          name="JoinRoom"
          component={JoinRoom}
          options={{ presentation: "transparentModal" }}
        />
        <Stack.Screen name="SetSource" component={SetSource} />
        <Stack.Screen name="SyncStatus" component={SyncStatus} />
        <Stack.Screen name="Room" component={Room} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
