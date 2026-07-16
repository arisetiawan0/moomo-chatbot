import assert from "node:assert/strict";

const baseUrl = process.env.CHAT_BASE_URL || "http://localhost:3000";

async function sendChat(messages) {
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
    signal: AbortSignal.timeout(60_000),
  });

  assert.equal(response.ok, true, `Chat API returned HTTP ${response.status}`);
  const body = await response.json();
  assert.ok(body.reply, "Chat API returned no reply");
  return body.reply;
}

function cardNames(reply) {
  if (reply.type === "product_detail") return [reply.item.product.nama];
  if (reply.type === "product_list") {
    return reply.products.map((item) => item.product.nama);
  }
  return [];
}

function assertOriginoteCleanser(reply, label) {
  const names = cardNames(reply);
  assert.ok(names.length > 0, `${label}: expected a product card`);
  assert.ok(
    names.every((name) => /originote/i.test(name) && /clea[ns]+er/i.test(name)),
    `${label}: expected Originote cleanser, received ${names.join(", ")}`
  );
  assert.ok(
    names.every((name) => !/zwitsal|minyak telon/i.test(name)),
    `${label}: unrelated Zwitsal/Minyak card leaked into response`
  );
}

const cases = [
  {
    label: "exact product name",
    messages: [
      {
        role: "user",
        text: "cek stok THE ORIGINOTE CICAMADE FACIAL CLEASER",
      },
    ],
    verify: (reply) => assertOriginoteCleanser(reply, "exact product name"),
  },
  {
    label: "minor typo",
    messages: [
      {
        role: "user",
        text: "cek stok THE ORIGINOTE CICAMDE FACIAL CLEASER",
      },
    ],
    verify: (reply) => assertOriginoteCleanser(reply, "minor typo"),
  },
  {
    label: "missing product",
    messages: [
      { role: "user", text: "cek stok BRANDTIDAKADA MAGIC SERUM" },
    ],
    verify: (reply) => {
      assert.equal(reply.type, "text", "missing product: expected text-only reply");
      assert.deepEqual(cardNames(reply), [], "missing product: card must not appear");
    },
  },
  {
    label: "orphan stock follow-up",
    messages: [{ role: "user", text: "ya cek stok nya" }],
    verify: (reply) => {
      assert.equal(reply.type, "text", "orphan follow-up: expected text-only reply");
      assert.deepEqual(cardNames(reply), [], "orphan follow-up: card must not appear");
    },
  },
  {
    label: "general product knowledge",
    messages: [{ role: "user", text: "apa manfaat serum niacinamide" }],
    verify: (reply) => {
      assert.equal(reply.type, "text", "general knowledge: expected text-only reply");
      assert.deepEqual(cardNames(reply), [], "general knowledge: card must not appear");
    },
  },
  {
    label: "referential price follow-up",
    messages: [
      { role: "user", text: "THE ORIGINOTE CICAMADE FACIAL CLEASER" },
      { role: "ai", text: "Produk ini membantu membersihkan wajah." },
      { role: "user", text: "berapa harganya?" },
    ],
    verify: (reply) =>
      assertOriginoteCleanser(reply, "referential price follow-up"),
  },
  {
    label: "referential stock follow-up",
    messages: [
      { role: "user", text: "THE ORIGINOTE CICAMADE FACIAL CLEASER" },
      { role: "ai", text: "Produk ini membantu membersihkan wajah." },
      { role: "user", text: "apa gunanya produk ini" },
      { role: "ai", text: "Produk ini digunakan sebagai facial cleanser." },
      { role: "user", text: "ya cek stok nya" },
    ],
    verify: (reply) =>
      assertOriginoteCleanser(reply, "referential stock follow-up"),
  },
];

for (const testCase of cases) {
  const reply = await sendChat(testCase.messages);
  testCase.verify(reply);
  console.log(`PASS ${testCase.label}`);
}
