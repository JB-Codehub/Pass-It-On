import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import {
  planRetry,
  trustedPushEndpoint,
  deviceAction,
} from "../../apps/api/dist/modules/administration/push-delivery.js";

test("PN-071/073/076/117 validate provider, Retry-After, expiry and exhausted retries", () => {
  assert.equal(
    trustedPushEndpoint(
      "https://updates.push.services.mozilla.com/wpush/v2/example",
    ),
    true,
  );
  assert.equal(
    trustedPushEndpoint("https://not-a-push-service.invalid/device"),
    false,
  );
  assert.equal(
    deviceAction.safeParse({
      action: "enable",
      endpoint: "https://web.push.apple.com/x",
      keys: { p256dh: "invalid", auth: "invalid" },
    }).success,
    false,
  );
  assert.equal(planRetry(1, 410), "expired");
  assert.equal(planRetry(1, 403), "failed");
  assert.equal(planRetry(6, 503), "failed");
  assert.equal(planRetry(1, 429, "120", 0).getTime(), 120000);
  assert.equal(planRetry(2, 503, undefined, 0).getTime(), 60000);
});

test("PN-051/052/063/080 service worker uses generic previews and a same-origin inbox link", async () => {
  const source = await readFile(
    new URL("../../../public/pio-push.js", import.meta.url),
    "utf8",
  );
  const handlers = new Map();
  const shown = [];
  const opened = [];
  const self = {
    location: { origin: "https://demo.example" },
    addEventListener: (name, fn) => handlers.set(name, fn),
    registration: {
      showNotification: (title, opts) =>
        Promise.resolve(shown.push({ title, ...opts })),
    },
    clients: {
      matchAll: async () => [],
      openWindow: async (url) => opened.push(url),
    },
  };
  runInNewContext(source, { self, URL });
  let operation;
  handlers.get("push")({
    data: {
      json() {
        throw Error("malformed");
      },
    },
    waitUntil: (task) => (operation = task),
  });
  await operation;
  assert.equal(shown[0].body, "You have a new update.");
  assert.equal(shown[0].data.id, null);
  const id = "d5d28ebd-3b99-4e54-a5c8-4b37a770d0bf";
  handlers.get("push")({
    data: {
      json: () => ({
        id,
        body: "private data",
        url: "https://outside.example",
      }),
    },
    waitUntil: (task) => (operation = task),
  });
  await operation;
  assert.equal(shown[1].body, shown[0].body);
  assert.equal(shown[1].tag, "pio-" + id);
  handlers.get("notificationclick")({
    notification: { close() {}, data: shown[1].data },
    waitUntil: (task) => (operation = task),
  });
  await operation;
  assert.deepEqual(opened, ["https://demo.example/notifications?open=" + id]);
  self.clients.matchAll = async () => [
    { navigate: async (url) => ({ focus: async () => opened.push(url) }) },
  ];
  handlers.get("notificationclick")({
    notification: { close() {}, data: { id: "https://outside.example" } },
    waitUntil: (task) => (operation = task),
  });
  await operation;
  assert.equal(opened.at(-1), "https://demo.example/notifications");
});
