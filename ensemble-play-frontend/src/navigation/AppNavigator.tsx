import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  LinkingOptions,
  NavigationContainer,
} from "@react-navigation/native";
import Header from "../components/Header/Header";
import Home from "../screens/Home";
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
        initialRouteName="Home"
        screenOptions={{
          header: Header,
        }}
      >
        <Stack.Screen name="Home" component={Home} />
        <Stack.Screen name="Room" component={Room} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
