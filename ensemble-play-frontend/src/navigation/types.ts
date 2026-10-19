export type RootStackParamList = {
  Splash: undefined;
  Profile: undefined;
  Home: undefined;
  JoinRoom: undefined;
  SetSource: { roomId: string };
  SyncStatus: { roomId: string };
  Room: {
    roomId: string;
    displayName: string;
    actionType: "create" | "join";
  };
};
