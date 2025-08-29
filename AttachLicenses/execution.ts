import {
  http,
} from "viem";
import { Account, privateKeyToAccount, Address } from "viem/accounts";
import { storyAeneid } from "viem/chains";
import {
  MintLicenseTokensRequest,
  StoryClient,
  StoryConfig,
} from "@story-protocol/core-sdk";

export type IPAccountExecuteWithSigRequest = {
  ipId: Address;
  to: Address;
  data: `0x${string}`;
  signer: Address;
  deadline: number | bigint | string;
  signature: Address;
  value?: number | bigint | string;
};

export class AttachLicensesExecution {
  async createClient(): Promise<StoryClient> {
    const privateKey: Address = `0x${process.env.DELEGATE_PRIVATE_KEY}` as any; // Using DELEGATE_PRIVATE_KEY
    const account: Account = privateKeyToAccount(privateKey);
    const config: StoryConfig = {
      account: account,
      transport: http(process.env.RPC_URL),
      chainId: storyAeneid.id,
    };
    const client = StoryClient.newClient(config);
    return client;
  }

  async executeAttachLicenseTerms(
    data: IPAccountExecuteWithSigRequest,
    // licenseTermsId: `0x${string}`,
    // ipId: `0x${string}`,
  ): Promise<string | undefined> {
    const client = await this.createClient();

    console.log("🚀 Executing attachLicenseTermsWithSig...");
    
    const response = await client.ipAccount.executeWithSig({
      ipId: data.ipId,
      to: data.to,
      data: data.data,
      signer: data.signer,
      deadline: data.deadline,
      signature: data.signature,
      value: data.value || 0n,
    });
    
   /*
    const response = await client.license.attachLicenseTerms({
      licenseTermsId: licenseTermsId,
      ipId: ipId,
    });
    */

    console.log("✅ License terms attached successfully:", response.txHash);

    return response.txHash;
  }

  async mintLicense(data: MintLicenseTokensRequest) {
    const client = await this.createClient();
    const response = await client.license.mintLicenseTokens(data);
    return response;
  }
}
