import * as StellarSdk from '@stellar/stellar-sdk';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Service to interact with the Soroban Escrow Contract.
 * The arbiter uses this to release or refund funds.
 */
export class EscrowService {
  private rpcUrl = 'https://soroban-testnet.stellar.org';
  private networkPassphrase = StellarSdk.Networks.TESTNET;
  private server: StellarSdk.rpc.Server;
  private arbiterKeypair: StellarSdk.Keypair;

  constructor(arbiterSecret: string) {
    this.server = new StellarSdk.rpc.Server(this.rpcUrl);
    this.arbiterKeypair = StellarSdk.Keypair.fromSecret(arbiterSecret);
  }

  /**
   * Releases the escrowed funds to the beneficiary.
   */
  async releaseEscrow(contractId: string): Promise<string> {
    return this.invokeContract(contractId, 'release');
  }

  /**
   * Refunds the escrowed funds back to the depositor.
   */
  async refundEscrow(contractId: string): Promise<string> {
    return this.invokeContract(contractId, 'refund');
  }

  private async invokeContract(contractId: string, method: string): Promise<string> {
    const account = await this.server.getAccount(this.arbiterKeypair.publicKey());
    
    // Create the contract call
    const contract = new StellarSdk.Contract(contractId);
    const operation = contract.call(method);

    const transaction = new StellarSdk.TransactionBuilder(account, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(operation)
      .setTimeout(30)
      .build();

    // Prepare for Soroban (simulate to get footprint/fees)
    const simulated = await this.server.simulateTransaction(transaction);
    if (StellarSdk.rpc.Api.isSimulationError(simulated)) {
      throw new Error(`Simulation failed: ${simulated.error}`);
    }

    const preparedTx = StellarSdk.assembleTransaction(transaction, simulated);
    preparedTx.sign(this.arbiterKeypair);

    // Submit
    const response = await this.server.sendTransaction(preparedTx);
    if (response.status === 'ERROR') {
      throw new Error('Transaction submission failed');
    }

    // Poll for status
    let status = response.status;
    let txResponse = response;
    while (status === 'PENDING') {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      txResponse = (await this.server.getTransaction(response.hash)) as any;
      status = txResponse.status;
    }

    if (status === 'SUCCESS') {
      return response.hash;
    } else {
      throw new Error(`Transaction failed on-chain`);
    }
  }
}
