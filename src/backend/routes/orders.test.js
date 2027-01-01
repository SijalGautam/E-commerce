const test = require("node:test");
const assert = require("node:assert/strict");
const { nextOrderStatus } = require("./orders");

const allowed = [
  ["seller", "confirm", "pending", "confirmed"],
  ["seller", "shipping", "confirmed", "shipping"],
  ["seller", "delivered", "confirmed", "shipped"],
  ["seller", "delivered", "shipping", "shipped"],
  ["customer", "received", "shipped", "received"],
  ["seller", "payment_received", "received", "paid"],
  ["customer", "cancel", "pending", "cancelled"],
  ["customer", "cancel", "confirmed", "cancelled"],
  ["customer", "cancel", "shipping", "cancelled"],
  ["seller", "cancel", "pending", "cancelled"],
  ["seller", "cancel", "confirmed", "cancelled"],
  ["seller", "cancel", "shipping", "cancelled"],
];

for (const [role, action, current, expected] of allowed) {
  test(`${role} ${action}: ${current} -> ${expected}`, () => {
    assert.equal(nextOrderStatus(role, action, current), expected);
  });
}

const rejected = [
  ["customer", "confirm", "pending"],
  ["customer", "shipping", "confirmed"],
  ["seller", "received", "shipped"],
  ["customer", "payment_received", "received"],
  ["customer", "cancel", "shipped"],
  ["seller", "cancel", "received"],
  ["seller", "confirm", "confirmed"],
  ["customer", "received", "received"],
  ["seller", "payment_received", "paid"],
];

for (const [role, action, current] of rejected) {
  test(`reject ${role} ${action} from ${current}`, () => {
    assert.equal(nextOrderStatus(role, action, current), null);
  });
}
