import { LicenseTerms } from "@story-protocol/core-sdk";
import { AttachLicensesSignatures } from "./signatures";
import {
  AttachLicensesExecution,
  IPAccountExecuteWithSigRequest,
} from "./execution";
import * as dotenv from "dotenv";

dotenv.config();

async function main() {
  try {
    console.log("🚀 Starting Story Protocol License Attachment Workflow");
    console.log("====================================================\n");

    // Validate environment variables
    console.log("🔍 Checking environment variables...");
    const requiredEnvVars = [
      "IP_OWNER_PRIVATE_KEY",
      "IP_OWNER_PUBLIC_KEY",
      "DELEGATE_PRIVATE_KEY",
      "DELEGATE_PUBLIC_KEY",
      "RPC_URL",
      "LICENSING_MODULE",
      "LICENSE_TEMPLATE",
      "STORY_SPG_NTF_CONTRACT",
    ];

    const missingVars = requiredEnvVars.filter(
      (varName) => !process.env[varName],
    );
    if (missingVars.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missingVars.join(", ")}`,
      );
    }
    console.log("✅ All environment variables are set\n");

    // Initialize classes
    const signaturesClient = new AttachLicensesSignatures();
    const executionClient = new AttachLicensesExecution();

    // =================================================================
    // BLOCK 1: CREATE IP ASSET AND LICENSE TERMS
    // =================================================================
    console.log("📦 BLOCK 1: Creating IP Asset and License Terms");
    console.log("===============================================");

    // Step 1.1: Create IP Asset
    console.log("🎨 Step 1.1: Creating IP Asset...");
    console.log(
      "📋 Recipient address:",
      process.env.IP_OWNER_PRIVATE_KEY
        ? "Set from IP_OWNER_PRIVATE_KEY"
        : "Not set",
    );
    console.log("📋 SPG NFT Contract:", process.env.STORY_SPG_NTF_CONTRACT);

    // To create a new IP Asset, uncomment below:
    const ipAssetResult = await signaturesClient.createIpAsset({
      recipient: process.env.IP_OWNER_PUBLIC_KEY as `0x${string}`
    });
    /*
    const ipAssetResult = {
      txHash:
        "0x7e43ec15b42b52355fbd1f582f12f6716de9d53da4e5d6dd36cd1abbd1be1ae7",
      ipId: "0xdc9ad34722663f1A1DA7c6A24CC3Bf7a290e3a3D" as `0x${string}`,
      tokenId: "2722",
    };
    */

    console.log("✅ IP Asset created successfully!");
    console.log("   📍 Transaction Hash:", ipAssetResult.txHash);
    console.log("   🆔 IP Asset ID:", ipAssetResult.ipId);
    console.log("   🎫 Token ID:", ipAssetResult.tokenId);
    console.log("");

    // Step 1.2: Define License Terms
    console.log("📄 Step 1.2: Defining License Terms...");
    const licenseTerms: LicenseTerms = {
      transferable: true,
      royaltyPolicy:
        "0xBe54FB168b3c982b7AaE60dB6CF75Bd8447b390E" as `0x${string}`,
      defaultMintingFee: 0n,
      expiration: 0n,
      commercialUse: true,
      commercialAttribution: false,
      commercializerChecker:
        "0x0000000000000000000000000000000000000000" as `0x${string}`,
      commercializerCheckerData: "0x" as `0x${string}`,
      commercialRevShare: 70,
      commercialRevCeiling: 0n,
      derivativesAllowed: true,
      derivativesAttribution: true,
      derivativesApproval: false,
      derivativesReciprocal: false,
      derivativeRevCeiling: 0n,
      currency: "0x1514000000000000000000000000000000000000" as `0x${string}`,
      uri: "",
    };

    console.log("📋 License Terms Configuration:");
    console.log("   🔄 Transferable:", licenseTerms.transferable);
    console.log("   💰 Commercial Use:", licenseTerms.commercialUse);
    console.log("   🌿 Derivatives Allowed:", licenseTerms.derivativesAllowed);
    console.log("   ⏰ Expiration:", licenseTerms.expiration.toString());
    console.log("");

    // Step 1.3: Create License Terms
    console.log("⚖️ Step 1.3: Registering License Terms...");
    const licenseResult = await signaturesClient.createLicense(licenseTerms);
    // To use a license already created, uncomment below:
    /*
    const licenseResult = {
      txHash: undefined,
      licenseId: 2212n,
    };
    */

    console.log("✅ License Terms registered successfully!");
    console.log("   📍 Transaction Hash:", licenseResult.txHash);
    console.log("   🆔 License Terms ID:", licenseResult.licenseId?.toString());
    console.log("");

    // Validate we have the required data for next block
    if (!licenseResult.licenseId) {
      throw new Error("Failed to get License Terms ID from registration");
    }

    // =================================================================
    // BLOCK 2: SIGN AND EXECUTE ATTACH LICENSE TERMS
    // =================================================================
    console.log("🔐 BLOCK 2: Signing and Executing License Attachment");
    console.log("===================================================");

    // Step 2.1: Prepare signature data
    const licenseTermsTemplate = process.env.LICENSE_TEMPLATE as `0x${string}`;
    console.log("📝 Step 2.1: Preparing signature for attachLicenseTerms...");
    console.log("📋 IP Asset ID:", ipAssetResult.ipId);
    console.log("📋 License Terms ID:", licenseResult.licenseId.toString());
    console.log("📋 License Template (PIL):", licenseTermsTemplate);
    console.log("📋 Licensing Module:", process.env.LICENSING_MODULE);

    // Step 2.2: IP Owner signs the transaction
    console.log("");
    console.log("👤 Step 2.2: IP Owner signing delegation message...");

    const signedData: IPAccountExecuteWithSigRequest =
      await signaturesClient.signAttachLicenseTermsV2(
        ipAssetResult.ipId!,
        licenseTermsTemplate,
        BigInt(licenseResult.licenseId.toString()),
      );
    
    console.log("✅ Signature created successfully!");
    console.log("   📍 Signer Address:", signedData.signer);
    console.log("   📍 Target Address:", signedData.to);
    console.log(
      "   📍 Deadline:",
      new Date(Number(signedData.deadline) * 1000).toISOString(),
    );
    console.log("   📍 Signature:", signedData.signature);
    console.log("");

    // Step 2.3: Delegate executes the signed transaction
    console.log("🤝 Step 2.3: Delegate executing signed transaction...");
    console.log("📋 Using delegate private key for execution");
    console.log("📋 Executing attachLicenseTerms via executeWithSig");

    const executionTxHash =
      await executionClient.executeAttachLicenseTerms(signedData);
    /* // To execute without signature but a permission instead, uncomment below:
    const executionTxHash = await executionClient.executeAttachLicenseTerms(
      licenseResult.licenseId.toString() as `0x${string}`,
      ipAssetResult.ipId,
    );
    */

    console.log("✅ License attachment executed successfully!");
    console.log("   📍 Final Transaction Hash:", executionTxHash);
    console.log("");

    // =================================================================
    // BLOCK 3: MINT LICENSE TOKENS
    // =================================================================
    console.log("🎫 BLOCK 3: Minting License Tokens");
    console.log("==================================");

    // Step 3.1: Prepare minting parameters
    console.log("🎨 Step 3.1: Preparing license token minting...");
    console.log("📋 License Terms ID:", licenseResult.licenseId.toString());
    console.log("📋 License Template:", licenseTermsTemplate);
    console.log("📋 Mint Amount:", 1);
    console.log("📋 Mint Receiver:", process.env.DELEGATE_PUBLIC_KEY);

    // Step 3.2: Mint license tokens
    console.log("");
    console.log("🪙 Step 3.2: Minting license tokens...");

    const mintResult = await executionClient.mintLicense({
      licensorIpId: ipAssetResult.ipId!,
      licenseTermsId: licenseResult.licenseId.toString(),
      licenseTemplate: licenseTermsTemplate,
      maxMintingFee: 0n, // The maximum fee the minter is willing to pay (in wei)
      maxRevenueShare: 70, // The maximum share percentage the minter is willing to give to the licensor (0-100)
      amount: BigInt(1),
      receiver: process.env.DELEGATE_PUBLIC_KEY as `0x${string}`,
    });

    console.log("✅ License tokens minted successfully!");
    console.log("   📍 Transaction Hash:", mintResult.txHash);
    console.log("   🎫 License Token IDs:", mintResult.licenseTokenIds);
    console.log("");

    // =================================================================
    // WORKFLOW SUMMARY
    // =================================================================
    console.log("🎉 WORKFLOW COMPLETED SUCCESSFULLY!");
    console.log("==================================");
    console.log("");
    console.log("📊 Summary:");
    console.log("   1️⃣ IP Asset Created:");
    console.log("      - IP ID:", ipAssetResult.ipId);
    console.log("      - Token ID:", ipAssetResult.tokenId);
    console.log("      - Creation Tx:", ipAssetResult.txHash);
    console.log("");
    console.log("   2️⃣ License Terms Registered:");
    console.log("      - License ID:", licenseResult.licenseId?.toString());
    console.log("      - Registration Tx:", licenseResult.txHash);
    console.log("");
    console.log("   3️⃣ License Terms Attached:");
    console.log("      - Attachment Tx:", executionTxHash);
    //console.log("      - IP Owner Signed:", signedData.signer);
    console.log("      - Delegate Executed:", "Successfully");
    console.log("");
    console.log("   4️⃣ License Tokens Minted:");
    console.log("      - Mint Tx:", mintResult.txHash);
    console.log("      - Token IDs:", mintResult.licenseTokenIds);
    console.log("      - Amount:", "1");
    console.log("      - Receiver:", process.env.DELEGATE_PUBLIC_KEY);
    console.log("");
    console.log(
      "🏁 Complete workflow: IP Asset → License Terms → Attachment → Minting!",
    );
  } catch (error: any) {
    console.error("❌ ERROR IN WORKFLOW:", error.message);

    if (error.cause) {
      console.error("🔍 Underlying cause:", error.cause);
    }

    if (error.stack) {
      console.error("📍 Stack trace:");
      console.error(error.stack);
    }

    // Log environment debugging info on error
    console.error("");
    console.error("🔧 Debug Information:");
    console.error("   - RPC URL:", process.env.RPC_URL ? "Set" : "Not set");
    console.error(
      "   - IP Owner Key:",
      process.env.IP_OWNER_PRIVATE_KEY ? "Set" : "Not set",
    );
    console.error(
      "   - IP Owner Public Key:",
      process.env.IP_OWNER_PUBLIC_KEY ? "Set" : "Not set",
    );
    console.error(
      "   - Delegate Key:",
      process.env.DELEGATE_PRIVATE_KEY ? "Set" : "Not set",
    );
    console.error(
      "   - Licensing Module:",
      process.env.LICENSING_MODULE ? "Set" : "Not set",
    );
    console.error(
      "   - SPG NFT Contract:",
      process.env.STORY_SPG_NTF_CONTRACT ? "Set" : "Not set",
    );

    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

export { main };
