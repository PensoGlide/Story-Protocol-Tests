# StoryTests

A TypeScript project for testing Story Protocol license attachment workflows using the Story Protocol Core SDK.

## Overview

This project demonstrates how to create IP assets, define license terms, and attach licenses using the Story Protocol platform. It includes functionality for:

- Creating IP assets using Story Protocol's SPG NFT contracts
- Defining custom license terms with commercial and derivative permissions
- Signing and executing license attachment transactions via delegation
- Minting license tokens for created IP assets

## Features

- **IP Asset Creation**: Create new intellectual property assets on the Story Protocol network
- **License Management**: Define and register custom license terms with granular permissions
- **Delegation Support**: Sign transactions with IP owner keys and execute via delegate accounts
- **Token Minting**: Mint license tokens for IP assets with attached license terms

## Prerequisites

- Node.js (v16 or later)
- npm or yarn
- TypeScript
- Access to Story Protocol testnet/mainnet

## Installation

```bash
npm install
```

## Configuration

Create a `.env` file in the root directory with the following variables:

```env
IP_OWNER_PRIVATE_KEY=your_ip_owner_private_key
IP_OWNER_PUBLIC_KEY=your_ip_owner_public_key
DELEGATE_PRIVATE_KEY=your_delegate_private_key
DELEGATE_PUBLIC_KEY=your_delegate_public_key
RPC_URL=your_rpc_endpoint
LICENSING_MODULE=licensing_module_address
LICENSE_TEMPLATE=license_template_address
STORY_SPG_NTF_CONTRACT=spg_nft_contract_address
```

## Usage

### Development Mode

```bash
npm run dev
```

### Build and Run

```bash
npm run build
npm start
```

### Clean Build Files

```bash
npm run clean
```

## Project Structure

```
AttachLicenses/
├── index.ts         # Main workflow orchestration
├── signatures.ts    # Signature generation and IP asset creation
└── execution.ts     # Transaction execution and license operations
```

## Workflow

The main workflow consists of four blocks:

1. **Block 1**: Create IP Asset and License Terms
   - Creates a new IP asset via SPG NFT contract
   - Defines license terms with commercial and derivative permissions

2. **Block 2**: Sign and Execute License Attachment
   - IP owner signs delegation message for license attachment
   - Delegate executes the signed transaction

3. **Block 3**: Mint License Tokens
   - Mints license tokens for the created IP asset
   - Transfers tokens to specified receiver address

## Dependencies

- `@story-protocol/core-sdk`: Core SDK for Story Protocol interactions
- `ethers`: Ethereum library for blockchain interactions
- `viem`: TypeScript interface for Ethereum
