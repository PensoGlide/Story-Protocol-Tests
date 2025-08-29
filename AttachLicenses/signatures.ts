import {
  createWalletClient,
  createPublicClient,
  http,
  encodeFunctionData,
  getAddress,
} from "viem";
import { Account, privateKeyToAccount, Address } from "viem/accounts";
import { storyAeneid } from "viem/chains";
import {
  LicenseTerms,
  CreateSetPermissionSignatureRequest,
  StoryClient,
  StoryConfig,
  getSignature,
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

export class AttachLicensesSignatures {
  async createClient(): Promise<StoryClient> {
    const privateKey: Address = `0x${process.env.IP_OWNER_PRIVATE_KEY}` as any; // Using IP_OWNER_PRIVATE_KEY
    const account: Account = privateKeyToAccount(privateKey);
    const config: StoryConfig = {
      account: account,
      transport: http(process.env.RPC_URL),
      chainId: storyAeneid.id,
    };
    const client = StoryClient.newClient(config);
    return client;
  }

  async createIpAsset({ recipient }: { recipient: `0x${string}` }) {
    const client = await this.createClient();
    const response = await client.ipAsset.mintAndRegisterIp({
      spgNftContract: process.env.STORY_SPG_NTF_CONTRACT as `0x${string}`,
      allowDuplicates: false,
      recipient,
    });

    return {
      txHash: response.txHash,
      ipId: response.ipId,
      tokenId: response.tokenId!.toString(),
    };
  }

  async createLicense(data: LicenseTerms) {
    const client = await this.createClient();
    const response = await client.license.registerPILTerms(data);
    return {
      txHash: response.txHash,
      licenseId: response.licenseTermsId,
    };
  }

  // Parameters for attachLicenseTerms
  // ipId - The IP Account address
  // licenseTermsId - Example license terms ID
  // licenseTemplate - The license template address
  async signAttachLicenseTerms(
    ipId: `0x${string}`,
    licenseTemplate: `0x${string}`,
    licenseTermsId: bigint,
  ): Promise<IPAccountExecuteWithSigRequest> {
    const privateKey: Address = `0x${process.env.IP_OWNER_PRIVATE_KEY}` as any; // Using IP_OWNER_PRIVATE_KEY
    const ownerAccount = privateKeyToAccount(privateKey);
    const publicClient = createPublicClient({
      chain: storyAeneid,
      transport: http(process.env.RPC_URL),
    });

    console.log("📋 IP Owner preparing to sign delegation...");

    // Contract addresses (from deployed contracts)
    const IP_ACCOUNT_ADDRESS = ipId;
    const LICENSING_MODULE_ADDRESS = process.env
      .LICENSING_MODULE as `0x${string}`;

    // Encode the function call data
    const functionData = encodeFunctionData({
      abi: [
        {
          name: "attachLicenseTerms",
          type: "function",
          inputs: [
            { name: "ipId", type: "address" },
            { name: "licenseTemplate", type: "address" },
            { name: "licenseTermsId", type: "uint256" },
          ],
        },
      ],
      functionName: "attachLicenseTerms",
      args: [ipId, licenseTemplate, licenseTermsId],
    });

    // EIP-712 domain for the IP Account
    const domain = {
      name: "Story Protocol IP Account",
      version: "1",
      chainId: storyAeneid.id,
      verifyingContract: IP_ACCOUNT_ADDRESS,
    };

    console.log("🔍 EIP-712 Domain Parameters:");
    console.log("  name:", domain.name);
    console.log("  version:", domain.version);
    console.log("  chainId:", domain.chainId);
    console.log("  verifyingContract:", domain.verifyingContract);

    // EIP-712 types
    const types = {
      Execute: [
        { name: "to", type: "address" },
        { name: "value", type: "uint256" },
        { name: "data", type: "bytes" },
        { name: "nonce", type: "bytes32" },
        { name: "deadline", type: "uint256" },
      ],
    };

    console.log("🔍 EIP-712 Types Structure:");
    console.log("  Generated typehash would be:");
    const typeString = `Execute(${types.Execute.map((f) => `${f.type} ${f.name}`).join(",")})`;
    console.log(`    ${typeString}`);

    // Get current nonce from IP Account
    const nonceResult = await publicClient.readContract({
      address: IP_ACCOUNT_ADDRESS,
      abi: [
        { name: "state", type: "function", outputs: [{ type: "bytes32" }] },
      ],
      functionName: "state",
    });
    const nonce = nonceResult as `0x${string}`;

    const deadline = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now

    // Message to sign
    const message = {
      to: LICENSING_MODULE_ADDRESS,
      value: 0n,
      data: functionData,
      nonce: nonce,
      deadline: BigInt(deadline),
    };

    console.log("🔍 Message to be signed:");
    console.log("  to:", message.to);
    console.log("  value:", message.value.toString());
    console.log("  data:", message.data);
    console.log("  nonce:", message.nonce.toString());
    console.log("  nonce (bigint):", BigInt(message.nonce).toString());
    console.log("  deadline:", message.deadline.toString());

    // Sign the message
    const signature = await ownerAccount.signTypedData({
      domain,
      types,
      primaryType: "Execute",
      message,
    });

    console.log("🔍 Signature Details:");
    console.log("  signature:", signature);
    console.log("  signature length:", signature.length);
    console.log("  signer address:", ownerAccount.address);
    console.log("  primaryType:", "Execute");

    console.log("✅ IP Owner signed delegation message");

    /* 
    // This block is to demonstrate an option where the owner of the IP Asset allows us to make any number of operations to the specified IP Asset
    
    // Calculate the function selector for attachLicenseTerms(address,address,uint256)
    const functionSignature = "attachLicenseTerms(address,address,uint256)";
    const functionSelector = keccak256(toHex(functionSignature)).slice(0, 10);
    console.log("🔍 Function Selector Calculation:");
    console.log("  Function signature:", functionSignature);
    console.log("  Calculated selector:", functionSelector);
    console.log("  Used selector:", "0x4b1b8a5b");

    const client = await this.createClient();
    await client.permission.setPermission({
      ipId: ipId,
      signer: process.env.DELEGATE_PUBLIC_KEY as `0x${string}`,
      to: LICENSING_MODULE_ADDRESS, // LicensingModule address
      permission: 1, // ALLOW
      //func: "0x4b1b8a5b", // attachLicenseTerms function selector
    });

    // Generate dummy function data for attachLicenseTerms
    const dummyFunctionData = encodeFunctionData({
      abi: [
        {
          name: "attachLicenseTerms",
          type: "function",
          inputs: [
            { name: "ipId", type: "address" },
            { name: "licenseTemplate", type: "address" },
            { name: "licenseTermsId", type: "uint256" },
          ],
        },
      ],
      functionName: "attachLicenseTerms",
      args: [ipId, licenseTemplate, licenseTermsId],
    });

    const dummyDeadline = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
    const dummySignature =
      "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1c" as `0x${string}`;


    return {
      ipId,
      to: LICENSING_MODULE_ADDRESS,
      data: dummyFunctionData,
      signer: ownerAccount.address,
      deadline: BigInt(dummyDeadline),
      signature: dummySignature,
    } as IPAccountExecuteWithSigRequest;
    */

    return {
      ipId,
      to: LICENSING_MODULE_ADDRESS,
      data: functionData,
      signer: ownerAccount.address,
      deadline: BigInt(deadline),
      signature,
    } as IPAccountExecuteWithSigRequest;
  }

  async createSignatureForAttachLicenseTerms(
    data: CreateSetPermissionSignatureRequest,
  ) {
    const client = await this.createClient();

    const permissionResponse =
      await client.permission.createSetPermissionSignature({
        ipId: "0xAliceIPAssetAddress", // Alice's IP Asset
        signer: "0xBobAddress", // Bob's address
        to: "0x04fbd8a2e56dd85CFD5500A4A4DfA955B9f1dE6f", // LicensingModule address
        permission: 1, // ALLOW
        func: "attachLicenseTerms", // Specific function
        deadline: Date.now() + 86400000, // 24 hours from now
      });

    return permissionResponse;
  }

  async signAttachLicenseTermsV2(
    ipId: `0x${string}`,
    licenseTemplate: `0x${string}`,
    licenseTermsId: bigint,
  ): Promise<IPAccountExecuteWithSigRequest> {
    const privateKey: Address = `0x${process.env.IP_OWNER_PRIVATE_KEY}` as any; // Using IP_OWNER_PRIVATE_KEY
    const account: Account = privateKeyToAccount(privateKey);
    const client = createWalletClient({
      account: account,
      chain: storyAeneid,
      transport: http(process.env.RPC_URL),
    });
    const storyClient = await this.createClient();

    const data = encodeFunctionData({
      abi: [
        {
          name: "attachLicenseTerms",
          type: "function",
          inputs: [
            { name: "ipId", type: "address" },
            { name: "licenseTemplate", type: "address" },
            { name: "licenseTermsId", type: "uint256" },
          ],
        },
      ],
      functionName: "attachLicenseTerms",
      args: [getAddress(ipId), getAddress(licenseTemplate), licenseTermsId],
    });

    // Get the IP Account nonce (state)
    const nonceResult = await storyClient.ipAccount.getIpAccountNonce(ipId);

    const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600); // 1 hour from now

    const LICENSING_MODULE_ADDRESS = process.env
      .LICENSING_MODULE as `0x${string}`;

    const { signature } = await getSignature({
      state: nonceResult,
      to: LICENSING_MODULE_ADDRESS,
      encodeData: data,
      wallet: client,
      verifyingContract: ipId,
      deadline: deadline,
      chainId: storyAeneid.id,
    });

    return {
      ipId,
      to: LICENSING_MODULE_ADDRESS,
      data: data,
      signer: account.address,
      deadline: deadline,
      signature,
    } as IPAccountExecuteWithSigRequest;
  }
}
