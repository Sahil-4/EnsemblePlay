import { sharedMediaStep, type SharedMediaPlace } from "../../src/lib/sharedMediaStep.ts";

describe("sharedMediaStep", () => {
  it.each<[string, SharedMediaPlace, string]>([
    ["Splash goes on by itself", { screen: "Splash", hasName: true }, "wait"],
    ["first start finishes the name", { screen: "Profile", hasName: false }, "wait"],
    ["Profile with a saved name", { screen: "Profile", hasName: true }, "goHome"],
    ["Join", { screen: "JoinRoom" }, "goHome"],
    ["Join while joining", { screen: "JoinRoom", busy: true }, "wait"],
    ["Pick a video", { screen: "SetSource" }, "fillIn"],
    ["Pick a video while setting one", { screen: "SetSource", busy: true }, "wait"],
    ["Home without a name", { screen: "Home", hasName: false, connected: true }, "askName"],
    ["Home without a connection", { screen: "Home", hasName: true, connected: false }, "wait"],
    ["Home", { screen: "Home", hasName: true, connected: true }, "createRoom"],
    [
      "Home while creating",
      { screen: "Home", hasName: true, connected: true, busy: true },
      "wait",
    ],
    ["Room as host", { screen: "Room", room: "host" }, "askHost"],
    ["Room as guest", { screen: "Room", room: "guest" }, "askGuest"],
    ["Room still joining", { screen: "Room", room: "none" }, "wait"],
    ["Room that ended", { screen: "Room", room: "ended" }, "goHome"],
  ])("%s", (_name, place, step) => {
    expect(sharedMediaStep(place)).toBe(step);
  });
});
