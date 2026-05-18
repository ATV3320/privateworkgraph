import {
  confidentialWorkEscrowAbi,
  deployedAddresses,
  mockUSDCAbi,
  workCredentialRegistryAbi,
} from "@confidential-workgraph/shared";
import type { Address } from "viem";

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as const;

type Deployment = {
  network?: string;
  chainId?: number;
  deployer?: string;
  demoClient?: string;
  demoFreelancer?: string;
  contracts?: {
    ConfidentialWorkEscrow?: string;
    WorkCredentialRegistry?: string;
    MockUSDC?: string;
  };
} | null;

const generated = deployedAddresses as Deployment;
const configuredChainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID || "11155111");
const generatedMatchesConfiguredChain = generated?.chainId === configuredChainId;

function addressFromEnv(envValue: string | undefined, generatedValue: string | undefined): Address {
  return (envValue || (generatedMatchesConfiguredChain ? generatedValue : undefined) || ZERO_ADDRESS) as Address;
}

export const contractAddresses = {
  workEscrow: addressFromEnv(process.env.NEXT_PUBLIC_WORK_ESCROW_ADDRESS, generated?.contracts?.ConfidentialWorkEscrow),
  credentialRegistry: addressFromEnv(process.env.NEXT_PUBLIC_CREDENTIAL_REGISTRY_ADDRESS, generated?.contracts?.WorkCredentialRegistry),
  mockUSDC: addressFromEnv(process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS, generated?.contracts?.MockUSDC),
};

export const abis = {
  workEscrow: confidentialWorkEscrowAbi,
  credentialRegistry: workCredentialRegistryAbi,
  mockUSDC: mockUSDCAbi,
};

export const deploymentInfo = {
  network: generatedMatchesConfiguredChain ? generated?.network || "unconfigured" : "sepolia",
  chainId: configuredChainId,
  deployer: addressFromEnv(undefined, generated?.deployer),
  demoClient: addressFromEnv(process.env.NEXT_PUBLIC_DEMO_CLIENT_ADDRESS, generated?.demoClient),
  demoFreelancer: addressFromEnv(process.env.NEXT_PUBLIC_DEMO_FREELANCER_ADDRESS, generated?.demoFreelancer),
};

export function contractsConfigured() {
  return Object.values(contractAddresses).every((address) => address !== ZERO_ADDRESS);
}
