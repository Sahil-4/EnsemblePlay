#!/usr/bin/env node
/**
 * EnsemblePlay backend smoke test
 *
 * Exercises every HTTP endpoint and Socket.IO event against a live server.
 * Each suite is independent — a failure in one does not abort the rest.
 * All sockets are force-closed in a finally block regardless of outcome.
 *
 * Prerequisites: server must be running before executing this script.
 *
 * Usage:
 *   npm run test:smoke                                    # default http://localhost:5000
 *   SERVER_URL=http://localhost:8000 npm run test:smoke   # custom port
 *   npm run test:smoke -- http://staging.host:5000        # point at any environment
 *
 * Or run directly with node:
 *   node scripts/smoke-test.mjs                          # default http://localhost:5000
 *   node scripts/smoke-test.mjs http://staging.host:5000
 *   SERVER_URL=http://staging.host:5000 node scripts/smoke-test.mjs
 */

import { io } from "socket.io-client";

// ── configuration ──────────────────────────────────────────────────────────

const SERVER = process.argv[2] ?? process.env.SERVER_URL ?? "http://localhost:5000";
const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? "";
const EVENT_TIMEOUT_MS = 3000; // max ms to wait for a socket event
const SETTLE_MS = 200; // ms for server state to propagate before asserting

// ── terminal colors ───────────────────────────────────────────────────────

const c = {
  ok: "\x1b[32m",
  fail: "\x1b[31m",
  section: "\x1b[36m",
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
};

// ── test state ─────────────────────────────────────────────────────────────

const openSockets = [];
let totalPassed = 0;
let totalFailed = 0;
let suitesPassed = 0;
let suitesFailed = 0;
let currentSuiteFailed = 0;

// ── helpers ────────────────────────────────────────────────────────────────

function pass(label) {
  console.log(`    ${c.ok}✓${c.reset} ${label}`);
  totalPassed++;
}

function fail(label) {
  console.log(`    ${c.fail}✗${c.reset} ${label}`);
  totalFailed++;
  currentSuiteFailed++;
}

function check(condition, label) {
  condition ? pass(label) : fail(label);
}

function section(title) {
  console.log(`\n  ${c.section}${title}${c.reset}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Wait for a socket event. Resolves null on timeout so callers never hang.
 */
function waitFor(socket, event, ms = EVENT_TIMEOUT_MS) {
  return Promise.race([
    new Promise((r) => socket.once(event, r)),
    new Promise((r) => setTimeout(() => r(null), ms)),
  ]);
}

/**
 * Connect a Socket.IO client and resolve once the server sends "connected".
 * Registered in openSockets for guaranteed cleanup in the finally block.
 */
function connect(label) {
  const socket = io(SERVER, { transports: ["websocket"] });
  openSockets.push(socket);
  return new Promise((resolve, reject) => {
    socket.on("connected", () => resolve(socket));
    socket.on("connect_error", (err) => reject(new Error(`${label}: ${err.message}`)));
    setTimeout(() => reject(new Error(`${label}: connection timed out`)), 5000);
  });
}

/** fetch with an AbortController timeout so HTTP calls never hang. */
async function get(path, timeoutMs = 5000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    return await fetch(`${SERVER}${path}`, {
      signal: ac.signal,
      headers: { Authorization: `Basic ${Buffer.from(`admin:${ADMIN_TOKEN}`).toString("base64")}` },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function getAdminRoom(roomId) {
  const res = await get("/admin/rooms");
  const data = await res.json();
  return data.rooms.find((r) => r.roomId === roomId);
}

/** Run a named suite. Catches exceptions so one suite cannot abort others. */
async function suite(title, fn) {
  console.log(`\n${c.bold}${title}${c.reset}`);
  currentSuiteFailed = 0;
  try {
    await fn();
  } catch (err) {
    console.log(`  ${c.fail}suite threw: ${err.message}${c.reset}`);
    currentSuiteFailed++;
    totalFailed++;
  }
  currentSuiteFailed === 0 ? suitesPassed++ : suitesFailed++;
}

// ── suites ─────────────────────────────────────────────────────────────────

async function suiteHttp() {
  section("Health check");

  const res = await get("/");
  const body = await res.json();
  check(res.status === 200, "GET /  →  200 OK");
  check(body.success === true, "GET /  →  body.success is true");
  check(typeof body.message === "string", "GET /  →  body.message is a string");

  section("Admin dashboard");

  const dashRes = await get("/admin/");
  const dashHtml = await dashRes.text();
  check(dashRes.status === 200, "GET /admin/  →  200 OK");
  check(
    dashRes.headers.get("content-type")?.includes("text/html") ?? false,
    "GET /admin/  →  content-type: text/html",
  );
  check(dashHtml.includes("EnsemblePlay Admin"), "GET /admin/  →  dashboard markup present");

  section("Admin rooms API — initial state");

  const roomsRes = await get("/admin/rooms");
  const roomsBody = await roomsRes.json();
  check(roomsRes.status === 200, "GET /admin/rooms  →  200 OK");
  check(typeof roomsBody.totalRooms === "number", "GET /admin/rooms  →  totalRooms is a number");
  check(
    typeof roomsBody.totalViewers === "number",
    "GET /admin/rooms  →  totalViewers is a number",
  );
  check(Array.isArray(roomsBody.rooms), "GET /admin/rooms  →  rooms is an array");
}

async function suiteRoomLifecycle() {
  section("Create room");

  const host = await connect("host");

  // room._id is the internal field name on the Room model
  const created = await new Promise((r) => {
    host.once("room-created", r);
    host.emit("create-room", { displayName: "TestHost" });
  });
  const roomId = created?.data?.room?._id;

  check(created?.success === true, "room-created: success=true");
  check(
    typeof roomId === "string" && roomId.length > 0,
    "room-created: roomId is a non-empty string",
  );
  check(created?.data?.host?.displayName === "TestHost", "room-created: host displayName correct");

  section("Join room");

  const [v1, v2] = await Promise.all([connect("viewer1"), connect("viewer2")]);

  // waitFor guards against server returning an error instead of the success event
  const [join1, join2] = await Promise.all([
    Promise.race([
      new Promise((r) => {
        v1.once("room-join-success", r);
        v1.emit("join-room", { roomId, displayName: "Alice" });
      }),
      new Promise((r) => setTimeout(() => r(null), EVENT_TIMEOUT_MS)),
    ]),
    Promise.race([
      new Promise((r) => {
        v2.once("room-join-success", r);
        v2.emit("join-room", { roomId, displayName: "Bob" });
      }),
      new Promise((r) => setTimeout(() => r(null), EVENT_TIMEOUT_MS)),
    ]),
  ]);

  check(join1?.success === true, "join-room: viewer 1 succeeds");
  check(join2?.success === true, "join-room: viewer 2 succeeds");

  await sleep(SETTLE_MS);
  const room = await getAdminRoom(roomId);
  // host is also stored in the viewers array by the service (host participates as a viewer)
  check(room !== undefined, "admin: room present");
  check(room?.host?.displayName === "TestHost", "admin: host displayName correct");
  check(room?.viewers.length === 3, "admin: 3 participants (host + Alice + Bob)");
  check(
    room?.viewers.some((v) => v.displayName === "Alice"),
    "admin: Alice listed",
  );
  check(
    room?.viewers.some((v) => v.displayName === "Bob"),
    "admin: Bob listed",
  );
  check(typeof room?.expiresAt === "number", "admin: expiresAt is a number");

  return { host, v1, v2, roomId };
}

async function suiteChat(host, v1, v2, roomId) {
  // send-message broadcasts receive-message to the whole room including the sender
  section("Message broadcast — Alice sends");

  // All three (Alice, Bob, host) should receive it
  const [atAlice, atBob, atHost] = await Promise.all([
    waitFor(v1, "receive-message"),
    waitFor(v2, "receive-message"),
    waitFor(host, "receive-message"),
    Promise.resolve(v1.emit("send-message", { roomId, messageContent: "Hello from Alice!" })),
  ]);

  check(atAlice?.success === true, "receive-message: Alice receives own message");
  check(atBob?.success === true, "receive-message: Bob receives it");
  check(atHost?.success === true, "receive-message: host receives it");
  check(atBob?.data?.message?.content === "Hello from Alice!", "message: content is correct");
  check(
    atBob?.data?.message?.viewerDisplayName === "Alice",
    "message: sender displayName is correct",
  );
  check(typeof atBob?.data?.message?.timestamp === "number", "message: timestamp is a number");

  section("Message broadcast — Bob sends");

  const [atAlice2, atHost2] = await Promise.all([
    waitFor(v1, "receive-message"),
    waitFor(host, "receive-message"),
    Promise.resolve(v2.emit("send-message", { roomId, messageContent: "Hi everyone!" })),
  ]);

  check(
    atAlice2?.data?.message?.content === "Hi everyone!",
    "receive-message: Alice receives Bob's message",
  );
  check(
    atHost2?.data?.message?.content === "Hi everyone!",
    "receive-message: host receives Bob's message",
  );
}

async function suiteTimeSync() {
  section("Time sync — no room needed");

  const socket = await connect("time sync");
  const before = Date.now();
  const res = await Promise.race([
    new Promise((r) => socket.emit("time-sync", {}, r)),
    new Promise((r) => setTimeout(() => r(null), EVENT_TIMEOUT_MS)),
  ]);
  check(res?.success === true, "time-sync: answers through the ack");
  check(Number.isInteger(res?.data?.serverTime), "time-sync: serverTime is in whole ms");
  // Loose, because the server may run on another machine.
  check(Math.abs(res?.data?.serverTime - before) < 60_000, "time-sync: serverTime is current");

  let answered = false;
  socket.onAny(() => (answered = true));
  socket.emit("time-sync");
  socket.emit("time-sync", "not an object", "not a function");
  await sleep(SETTLE_MS);
  check(!answered && socket.connected, "time-sync: without an ack nothing is sent");
}

async function suitePlayback(host, v1, roomId) {
  const remoteURL =
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

  section("Set video source");

  // set-video-source uses socket.to() — broadcast goes to room EXCEPT host
  const srcAtViewer = waitFor(v1, "set-video-source");
  host.emit("set-video-source", { roomId, remoteURL });
  const srcRes = await srcAtViewer;
  check(srcRes?.success === true, "set-video-source: viewer receives broadcast");
  check(srcRes?.data?.remoteURL === remoteURL, "set-video-source: remoteURL matches");

  await sleep(SETTLE_MS);
  let room = await getAdminRoom(roomId);
  check(room?.playback.remoteURL === remoteURL, "admin: remoteURL updated");
  check(Number.isInteger(srcRes?.data?.serverTime), "set-video-source: carries serverTime");

  section("Play");

  // play uses io.to() — broadcast goes to everyone including host
  const playAtViewer = waitFor(v1, "play");
  host.emit("play", { roomId, playbackTime: 0 });
  const playRes = await playAtViewer;
  check(playRes?.success === true, "play: viewer receives broadcast");
  check(playRes?.data?.playbackTime === 0, "play: playbackTime is 0");

  await sleep(SETTLE_MS);
  room = await getAdminRoom(roomId);
  check(room?.playback.isPlaying === true, "admin: isPlaying=true");
  check(room?.playback.currentTime === 0, "admin: currentTime=0");

  section("Seek");

  const seekAtViewer = waitFor(v1, "seek");
  host.emit("seek", { roomId, playbackTime: 120 });
  const seekRes = await seekAtViewer;
  check(seekRes?.success === true, "seek: viewer receives broadcast");
  check(seekRes?.data?.playbackTime === 120, "seek: playbackTime is 120");

  await sleep(SETTLE_MS);
  room = await getAdminRoom(roomId);
  check(room?.playback.currentTime === 120, "admin: currentTime=120");
  check(room?.playback.isPlaying === true, "admin: still playing after seek");

  section("Change video source while playing");

  const newSrcAtViewer = waitFor(v1, "set-video-source");
  host.emit("set-video-source", { roomId, remoteURL: `${remoteURL}?other` });
  const newSrcRes = await newSrcAtViewer;
  await sleep(SETTLE_MS);
  room = await getAdminRoom(roomId);
  check(room?.playback.isPlaying === true, "admin: still playing after a new source");
  check(room?.playback.currentTime === 0, "admin: new source starts at 0");
  check(
    room?.playback.lastSynced === newSrcRes?.data?.serverTime,
    "admin: new source is timed from serverTime",
  );
  const backAtViewer = waitFor(v1, "set-video-source");
  host.emit("set-video-source", { roomId, remoteURL });
  await backAtViewer;

  section("Pause");

  const pauseAtViewer = waitFor(v1, "pause");
  host.emit("pause", { roomId, playbackTime: 120 });
  const pauseRes = await pauseAtViewer;
  check(pauseRes?.success === true, "pause: viewer receives broadcast");
  check(pauseRes?.data?.playbackTime === 120, "pause: playbackTime is 120");

  await sleep(SETTLE_MS);
  room = await getAdminRoom(roomId);
  check(room?.playback.isPlaying === false, "admin: isPlaying=false after pause");
  check(room?.playback.currentTime === 120, "admin: currentTime still 120");

  section("Get playback info");

  // get-playback-info responds only to the requesting socket
  const pbRes = await Promise.race([
    new Promise((r) => {
      v1.once("get-playback-info", r);
      v1.emit("get-playback-info", { roomId });
    }),
    new Promise((r) => setTimeout(() => r(null), EVENT_TIMEOUT_MS)),
  ]);
  check(pbRes?.success === true, "get-playback-info: succeeds");
  check(pbRes?.data?.playback?.isPlaying === false, "get-playback-info: isPlaying matches");
  check(pbRes?.data?.playback?.currentTime === 120, "get-playback-info: currentTime matches");
  check(pbRes?.data?.playback?.remoteURL === remoteURL, "get-playback-info: remoteURL matches");
}

async function suiteReadyState(v1, v2, roomId) {
  section("Mark ready");

  // host is in the viewers array but only Alice and Bob are being marked ready here
  v1.emit("viewer-ready", { roomId });
  v2.emit("viewer-ready", { roomId });
  await sleep(SETTLE_MS);

  let room = await getAdminRoom(roomId);
  const joinedViewers = room?.viewers.filter((v) => v.displayName !== "TestHost");
  check(
    joinedViewers?.every((v) => v.isReady),
    "admin: Alice and Bob both ready",
  );

  section("Mark unready");

  v1.emit("viewer-unready", { roomId });
  await sleep(SETTLE_MS);

  room = await getAdminRoom(roomId);
  const alice = room?.viewers.find((v) => v.displayName === "Alice");
  const bob = room?.viewers.find((v) => v.displayName === "Bob");
  check(alice?.isReady === false, "admin: Alice reverted to not-ready");
  check(bob?.isReady === true, "admin: Bob remains ready");
}

async function suiteLeaveRoom(host, v2, roomId) {
  section("Viewer leaves room");

  // viewer-left is broadcast via socket.to() — host receives it, v2 (leaver) does not
  const leftAtHost = waitFor(host, "viewer-left");
  v2.emit("leave-room", { roomId });
  const leftRes = await leftAtHost;

  check(leftRes?.success === true, "viewer-left: host receives broadcast");
  check(leftRes?.data?.viewerSocketId === v2.id, "viewer-left: viewerSocketId matches");

  await sleep(SETTLE_MS);
  const room = await getAdminRoom(roomId);
  check(room?.viewers.length === 2, "admin: 2 participants remain (host + Alice)");
  check(!room?.viewers.find((v) => v.displayName === "Bob"), "admin: Bob no longer in room");
  check(!!room?.viewers.find((v) => v.displayName === "Alice"), "admin: Alice still in room");
}

async function suiteErrorCases(v1, roomId) {
  section("Unauthorized action — viewer destroy-room");

  // destroyRoom passes socket.id to the service which checks against host
  const errDestroy = await Promise.race([
    new Promise((r) => {
      v1.once("error", r);
      v1.emit("destroy-room", { roomId });
    }),
    new Promise((r) => setTimeout(() => r(null), EVENT_TIMEOUT_MS)),
  ]);
  check(errDestroy?.success === false, "viewer destroy-room → error");

  section("Invalid room ID");

  const outsider = await connect("outsider");

  const joinFailed = await Promise.race([
    new Promise((r) => {
      outsider.once("room-join-failed", r);
      outsider.emit("join-room", { roomId: "DOESNOTEXIST", displayName: "Ghost" });
    }),
    new Promise((r) => setTimeout(() => r(null), EVENT_TIMEOUT_MS)),
  ]);
  check(joinFailed?.success === false, "join non-existent room → room-join-failed");

  section("Malformed payloads");

  const errMissingName = await Promise.race([
    new Promise((r) => {
      outsider.once("error", r);
      outsider.emit("create-room", {});
    }),
    new Promise((r) => setTimeout(() => r(null), EVENT_TIMEOUT_MS)),
  ]);
  check(errMissingName?.success === false, "create-room missing displayName → error");

  const errMissingRoomId = await Promise.race([
    new Promise((r) => {
      outsider.once("error", r);
      outsider.emit("leave-room", {});
    }),
    new Promise((r) => setTimeout(() => r(null), EVENT_TIMEOUT_MS)),
  ]);
  check(errMissingRoomId?.success === false, "leave-room missing roomId → error");

  section("Admin API — state reflects active rooms");

  const roomsRes = await get("/admin/rooms");
  const roomsBody = await roomsRes.json();
  check(roomsBody.totalRooms >= 1, "admin/rooms: at least 1 active room");
  check(roomsBody.totalViewers >= 1, "admin/rooms: at least 1 active viewer");
}

async function suiteDestroyRoom(host, v1, roomId) {
  section("Destroy room");

  // room-destroyed broadcast uses io.to() — everyone in the room receives it
  const destroyedAtViewer = waitFor(v1, "room-destroyed");
  host.emit("destroy-room", { roomId });
  const destroyRes = await destroyedAtViewer;

  check(destroyRes?.success === true, "room-destroyed: viewer receives broadcast");
  check(destroyRes?.data?.roomId === roomId, "room-destroyed: roomId matches");

  await sleep(SETTLE_MS);
  const room = await getAdminRoom(roomId);
  check(room === undefined, "admin: room removed after destroy");
}

async function suiteDisconnectCleanup() {
  section("Host disconnect removes room");

  const host2 = await connect("host2");
  const created2 = await new Promise((r) => {
    host2.once("room-created", r);
    host2.emit("create-room", { displayName: "TempHost" });
  });
  const roomId2 = created2?.data?.room?._id;

  await sleep(SETTLE_MS);
  let room2 = await getAdminRoom(roomId2);
  check(room2 !== undefined, "room exists before host2 disconnects");

  host2.disconnect();
  await sleep(600);
  room2 = await getAdminRoom(roomId2);
  check(room2 === undefined, "room removed after host2 disconnects");

  section("Viewer disconnect does not remove room");

  const host3 = await connect("host3");
  const created3 = await new Promise((r) => {
    host3.once("room-created", r);
    host3.emit("create-room", { displayName: "PersistHost" });
  });
  const roomId3 = created3?.data?.room?._id;

  const v3 = await connect("viewer3");
  await Promise.race([
    new Promise((r) => {
      v3.once("room-join-success", r);
      v3.emit("join-room", { roomId: roomId3, displayName: "TempViewer" });
    }),
    new Promise((r) => setTimeout(() => r(null), EVENT_TIMEOUT_MS)),
  ]);

  v3.disconnect();
  await sleep(600);
  const room3 = await getAdminRoom(roomId3);
  // host (PersistHost) is still in the viewers array — only TempViewer should be gone
  check(room3 !== undefined, "room persists after viewer disconnects");
  check(
    !room3?.viewers.some((v) => v.displayName === "TempViewer"),
    "disconnected viewer removed from room",
  );
  check(
    room3?.viewers.some((v) => v.displayName === "PersistHost"),
    "host still present in room after viewer disconnect",
  );

  host3.emit("destroy-room", { roomId: roomId3 });
  await sleep(SETTLE_MS);
}

// ── entry point ────────────────────────────────────────────────────────────

async function main() {
  console.log(`${c.bold}EnsemblePlay — backend smoke test${c.reset}`);
  console.log(`${c.dim}server: ${SERVER}${c.reset}\n`);

  try {
    await get("/", 3000);
  } catch {
    console.error(`${c.fail}server unreachable at ${SERVER} — is it running?${c.reset}`);
    process.exit(1);
  }

  let roomCtx;

  try {
    await suite("HTTP Endpoints", suiteHttp);
    await suite("Time Sync", suiteTimeSync);
    await suite("Room Lifecycle", async () => {
      roomCtx = await suiteRoomLifecycle();
    });

    if (roomCtx) {
      const { host, v1, v2, roomId } = roomCtx;
      await suite("Chat", () => suiteChat(host, v1, v2, roomId));
      await suite("Playback", () => suitePlayback(host, v1, roomId));
      await suite("Ready State", () => suiteReadyState(v1, v2, roomId));
      await suite("Leave Room", () => suiteLeaveRoom(host, v2, roomId));
      await suite("Error Cases", () => suiteErrorCases(v1, roomId));
      await suite("Destroy Room", () => suiteDestroyRoom(host, v1, roomId));
    } else {
      console.log(`\n${c.fail}Room Lifecycle failed — skipping dependent suites.${c.reset}`);
    }

    await suite("Disconnect Cleanup", suiteDisconnectCleanup);
  } finally {
    for (const s of openSockets) {
      if (s.connected) s.disconnect();
    }
  }

  const total = totalPassed + totalFailed;
  const totalSuites = suitesPassed + suitesFailed;
  console.log(`\n${"─".repeat(48)}`);
  console.log(`Suites  ${suitesPassed}/${totalSuites} passed`);
  console.log(`Checks  ${totalPassed}/${total} passed`);

  if (totalFailed === 0) {
    console.log(`\n${c.ok}${c.bold}All checks passed.${c.reset}\n`);
  } else {
    console.log(`\n${c.fail}${c.bold}${totalFailed} check(s) failed.${c.reset}\n`);
  }

  process.exit(totalFailed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(`\n${c.fail}Fatal: ${err.message}${c.reset}`);
  for (const s of openSockets) {
    if (s.connected) s.disconnect();
  }
  process.exit(1);
});
