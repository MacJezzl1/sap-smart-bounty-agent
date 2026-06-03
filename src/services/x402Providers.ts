import { Connection, Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import { Wallet } from "ethers";
import type { EVMProvider, SolanaWalletAdapter } from "@acedatacloud/x402-client";

export function createEvmTypedDataProvider(privateKey: string): { address: string; provider: EVMProvider } {
  const wallet = new Wallet(privateKey);
  return {
    address: wallet.address,
    provider: {
      async request(args: { method: string; params?: unknown[] }): Promise<unknown> {
        if (args.method !== "eth_signTypedData_v4") {
          throw new Error(`Unsupported EVM provider method: ${args.method}`);
        }
        const rawTypedData = args.params?.[1];
        if (typeof rawTypedData !== "string") {
          throw new Error("eth_signTypedData_v4 requires typed data as JSON string");
        }
        const typedData = JSON.parse(rawTypedData) as {
          domain: Record<string, unknown>;
          types: Record<string, Array<{ name: string; type: string }>>;
          primaryType?: string;
          message: Record<string, unknown>;
        };
        const types = { ...typedData.types };
        delete types.EIP712Domain;
        return wallet.signTypedData(typedData.domain, types, typedData.message);
      }
    }
  };
}

export function createSolanaKeypairWallet(privateKeyBase58: string, rpcUrl: string): SolanaWalletAdapter {
  const keypair = Keypair.fromSecretKey(bs58.decode(privateKeyBase58));
  const connection = new Connection(rpcUrl, "confirmed");

  return {
    publicKey: keypair.publicKey,
    async signAndSendTransaction(tx: unknown): Promise<string> {
      const transaction = tx as {
        sign(...signers: Keypair[]): void;
        serialize(): Buffer;
      };
      transaction.sign(keypair);
      return connection.sendRawTransaction(transaction.serialize(), {
        skipPreflight: false,
        preflightCommitment: "confirmed"
      });
    }
  };
}
