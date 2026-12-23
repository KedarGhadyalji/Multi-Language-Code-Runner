import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Webhook } from "svix";
import { newTest } from "./setup";

const SECRET = "whsec_" + btoa("multi-language-code-runner-test-secret-0123456789");

function signed(payload: object, secret = SECRET) {
  const body = JSON.stringify(payload);
  const id = "msg_1";
  const ts = new Date();
  const sig = new Webhook(secret).sign(id, ts, body);
  return {
    body,
    headers: {
      "svix-id": id,
      "svix-timestamp": String(Math.floor(ts.getTime() / 1000)),
      "svix-signature": sig,
    },
  };
}

const userEvent = (type: string, extra: object = {}) => ({
  type,
  data: {
    id: "user_1",
    first_name: "Ada",
    last_name: "Lovelace",
    primary_email_address_id: "e2",
    email_addresses: [
      { id: "e1", email_address: "old@x.com" },
      { id: "e2", email_address: "ada@x.com" },
    ],
    ...extra,
  },
});

describe("clerk webhook", () => {
  const original = process.env.CLERK_WEBHOOK_SECRET;
  beforeEach(() => {
    process.env.CLERK_WEBHOOK_SECRET = SECRET;
  });
  afterEach(() => {
    process.env.CLERK_WEBHOOK_SECRET = original;
  });

  it("rejects requests without svix headers", async () => {
    const t = newTest();
    const res = await t.fetch("/clerk-webhook", { method: "POST", body: "{}" });
    expect(res.status).toBe(400);
  });

  it("rejects a bad signature", async () => {
    // The webhook logs the verification failure; keep that out of the test output.
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const t = newTest();
    const { body, headers } = signed(userEvent("user.created"), "whsec_" + btoa("another-secret-value-123456"));
    const res = await t.fetch("/clerk-webhook", { method: "POST", body, headers });
    expect(res.status).toBe(400);
    expect(log).toHaveBeenCalledWith("Error verifying webhook:", expect.anything());
    log.mockRestore();
    expect(await t.run((c) => c.db.query("users").collect())).toHaveLength(0);
  });

  it("verifies the raw body even with non-canonical JSON", async () => {
    const t = newTest();
    // Extra whitespace would break a parse+stringify round trip.
    const raw = JSON.stringify(userEvent("user.created"), null, 2);
    const id = "msg_2";
    const ts = new Date();
    const sig = new Webhook(SECRET).sign(id, ts, raw);
    const res = await t.fetch("/clerk-webhook", {
      method: "POST",
      body: raw,
      headers: { "svix-id": id, "svix-timestamp": String(Math.floor(ts.getTime() / 1000)), "svix-signature": sig },
    });
    expect(res.status).toBe(200);
  });

  it("creates then updates a user using the primary email", async () => {
    const t = newTest();
    let r = signed(userEvent("user.created"));
    expect((await t.fetch("/clerk-webhook", { method: "POST", ...r })).status).toBe(200);
    r = signed(userEvent("user.updated", { first_name: "Augusta" }));
    expect((await t.fetch("/clerk-webhook", { method: "POST", ...r })).status).toBe(200);
    const rows = await t.run((c) => c.db.query("users").collect());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ email: "ada@x.com", name: "Augusta Lovelace" });
  });

  it("does not crash for a user with no email address", async () => {
    const t = newTest();
    const r = signed(userEvent("user.created", { email_addresses: [], primary_email_address_id: null }));
    expect((await t.fetch("/clerk-webhook", { method: "POST", ...r })).status).toBe(200);
    const rows = await t.run((c) => c.db.query("users").collect());
    expect(rows[0].email).toBe("");
  });

  it("user.deleted removes the user and their history", async () => {
    const t = newTest();
    await t.fetch("/clerk-webhook", { method: "POST", ...signed(userEvent("user.created")) });
    await t.run((c) => c.db.insert("codeExecutions", { userId: "user_1", language: "go", code: "x" }));
    const del = signed({ type: "user.deleted", data: { id: "user_1", deleted: true, object: "user" } });
    expect((await t.fetch("/clerk-webhook", { method: "POST", ...del })).status).toBe(200);
    expect(await t.run((c) => c.db.query("users").collect())).toHaveLength(0);
    expect(await t.run((c) => c.db.query("codeExecutions").collect())).toHaveLength(0);
  });
});
