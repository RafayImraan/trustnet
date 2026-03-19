import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const stateFile = path.join(__dirname, "..", "data", "runtime", "hedera.json");

let sdk;
let client;
let stateCache;

async function readState() {
  if (stateCache) return stateCache;
  try {
    stateCache = JSON.parse(await fs.readFile(stateFile, "utf8"));
  } catch {
    stateCache = {};
  }
  return stateCache;
}

async function writeState(nextState) {
  stateCache = nextState;
  await fs.mkdir(path.dirname(stateFile), { recursive: true });
  await fs.writeFile(stateFile, JSON.stringify(nextState, null, 2));
}

async function getSdk() {
  if (sdk) return sdk;
  try {
    sdk = await import("@hashgraph/sdk");
    return sdk;
  } catch {
    return null;
  }
}

async function getClient() {
  if (client) return client;
  if (!process.env.HEDERA_ACCOUNT_ID || !process.env.HEDERA_PRIVATE_KEY) return null;

  const loadedSdk = await getSdk();
  if (!loadedSdk) return null;

  client =
    process.env.HEDERA_NETWORK === "mainnet"
      ? loadedSdk.Client.forMainnet()
      : loadedSdk.Client.forTestnet();

  client.setOperator(
    process.env.HEDERA_ACCOUNT_ID,
    process.env.HEDERA_PRIVATE_KEY
  );

  return client;
}

async function ensureTopicId() {
  if (process.env.HEDERA_TOPIC_ID) return process.env.HEDERA_TOPIC_ID;
  const loadedClient = await getClient();
  const loadedSdk = await getSdk();
  if (!loadedClient || !loadedSdk) return null;

  const state = await readState();
  if (state.topicId) return state.topicId;

  const tx = await new loadedSdk.TopicCreateTransaction()
    .setTopicMemo("TrustNet AI trust event stream")
    .execute(loadedClient);
  const receipt = await tx.getReceipt(loadedClient);

  const nextState = { ...state, topicId: receipt.topicId.toString() };
  await writeState(nextState);
  return nextState.topicId;
}

async function ensureTokenId() {
  if (process.env.HEDERA_TOKEN_ID) return process.env.HEDERA_TOKEN_ID;
  const loadedClient = await getClient();
  const loadedSdk = await getSdk();
  if (!loadedClient || !loadedSdk) return null;

  const state = await readState();
  if (state.tokenId) return state.tokenId;

  const privateKey = loadedSdk.PrivateKey.fromString(process.env.HEDERA_PRIVATE_KEY);
  const tx = await new loadedSdk.TokenCreateTransaction()
    .setTokenName(process.env.HEDERA_TOKEN_NAME || "TrustNet AI Token")
    .setTokenSymbol(process.env.HEDERA_TOKEN_SYMBOL || "TRUST")
    .setDecimals(2)
    .setInitialSupply(1000000)
    .setTreasuryAccountId(process.env.HEDERA_ACCOUNT_ID)
    .setSupplyType(loadedSdk.TokenSupplyType.Infinite)
    .setAdminKey(privateKey.publicKey)
    .setSupplyKey(privateKey.publicKey)
    .freezeWith(loadedClient)
    .sign(privateKey)
    .then((frozen) => frozen.execute(loadedClient));

  const receipt = await tx.getReceipt(loadedClient);
  const nextState = { ...state, tokenId: receipt.tokenId.toString() };
  await writeState(nextState);
  return nextState.tokenId;
}

function simulatedTx(prefix) {
  return `${prefix}-${Date.now()}`;
}

export async function logTrustEvent(event) {
  const loadedClient = await getClient();
  const loadedSdk = await getSdk();
  const topicId = await ensureTopicId();

  if (!loadedClient || !loadedSdk || !topicId) {
    return {
      mode: "simulated",
      transactionId: simulatedTx("sim-hcs"),
      topicId: process.env.HEDERA_TOPIC_ID || "demo-topic",
    };
  }

  try {
    const tx = await new loadedSdk.TopicMessageSubmitTransaction()
      .setTopicId(topicId)
      .setMessage(JSON.stringify(event))
      .execute(loadedClient);

    const receipt = await tx.getReceipt(loadedClient);
    return {
      mode: "hedera-testnet",
      transactionId: tx.transactionId.toString(),
      topicId,
      status: receipt.status.toString(),
    };
  } catch (error) {
    return {
      mode: "simulated",
      transactionId: simulatedTx("sim-hcs"),
      topicId,
      error: error.message,
    };
  }
}

export async function rewardTrustTokens({
  userId,
  recipientAccountId,
  amount,
  memo,
}) {
  if (!amount || amount <= 0) {
    return {
      status: "blocked",
      amount: 0,
      reason: "No reward issued for suspicious activity",
    };
  }

  const loadedClient = await getClient();
  const loadedSdk = await getSdk();
  const tokenId = await ensureTokenId();

  if (!loadedClient || !loadedSdk || !recipientAccountId || !tokenId) {
    return {
      status: "simulated",
      amount,
      tokenId: tokenId || process.env.HEDERA_TOKEN_ID || "demo-trust-token",
      transactionId: simulatedTx("sim-hts"),
      recipientAccountId: recipientAccountId || `pending:${userId}`,
      memo,
    };
  }

  try {
    const tx = await new loadedSdk.TransferTransaction()
      .addTokenTransfer(tokenId, process.env.HEDERA_ACCOUNT_ID, -amount)
      .addTokenTransfer(tokenId, recipientAccountId, amount)
      .setTransactionMemo(memo || "TrustNet AI reward")
      .execute(loadedClient);

    const receipt = await tx.getReceipt(loadedClient);
    return {
      status: "hedera-testnet",
      amount,
      tokenId,
      transactionId: tx.transactionId.toString(),
      recipientAccountId,
      receiptStatus: receipt.status.toString(),
    };
  } catch (error) {
    return {
      status: "simulated",
      amount,
      tokenId,
      transactionId: simulatedTx("sim-hts"),
      recipientAccountId,
      error: error.message,
    };
  }
}
