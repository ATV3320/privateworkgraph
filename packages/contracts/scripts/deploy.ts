import fs from "node:fs";
import path from "node:path";
import hre from "hardhat";

const TASK_COFHE_MOCKS_DEPLOY = "task:cofhe-mocks:deploy";

type Deployment = {
  network: string;
  chainId: number;
  deployer: string;
  demoClient: string;
  demoFreelancer: string;
  contracts: {
    MockUSDC: string;
    WorkCredentialRegistry: string;
    ConfidentialWorkEscrow: string;
  };
};

type TxLike = {
  hash?: string;
  wait: () => Promise<unknown>;
};

function explorerBaseUrl(chainId: bigint) {
  if (chainId === 11155111n) return "https://sepolia.etherscan.io";
  if (chainId === 84532n) return "https://sepolia.basescan.org";
  return null;
}

function addressLine(label: string, address: string, chainId: bigint) {
  const explorer = explorerBaseUrl(chainId);
  console.log(`${label}: ${address}${explorer ? ` (${explorer}/address/${address})` : ""}`);
}

async function waitForTx(txPromise: Promise<TxLike>, label: string, chainId: bigint) {
  const tx = await txPromise;
  const explorer = explorerBaseUrl(chainId);
  console.log(`${label}: transaction sent${tx.hash ? ` ${tx.hash}` : ""}${explorer && tx.hash ? ` (${explorer}/tx/${tx.hash})` : ""}`);
  await tx.wait();
  console.log(`${label}: confirmed`);
}

function writeDeployment(deployment: Deployment) {
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(deploymentsDir, { recursive: true });
  fs.writeFileSync(path.join(deploymentsDir, `${hre.network.name}.json`), `${JSON.stringify(deployment, null, 2)}\n`);
}

async function main() {
  const network = await hre.ethers.provider.getNetwork();
  const [deployer, client, freelancer] = await hre.ethers.getSigners();
  if (!deployer) {
    throw new Error(
      "No deployer wallet available. Add PRIVATE_KEY to the root .env file before running pnpm contracts:deploy:testnet.",
    );
  }
  const latestNonce = await hre.ethers.provider.getTransactionCount(deployer.address, "latest");
  const pendingNonce = await hre.ethers.provider.getTransactionCount(deployer.address, "pending");
  if (network.chainId !== 31337n && pendingNonce > latestNonce) {
    throw new Error(
      `Deployer has ${pendingNonce - latestNonce} pending transaction(s). Wait for them to confirm or speed them up in the wallet, then rerun pnpm contracts:deploy:testnet.`,
    );
  }
  const demoClient = process.env.DEMO_CLIENT_ADDRESS || client?.address || deployer.address;
  const demoFreelancer = process.env.DEMO_FREELANCER_ADDRESS || freelancer?.address || deployer.address;

  if (network.chainId === 31337n) {
    await hre.run(TASK_COFHE_MOCKS_DEPLOY);
  }

  const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
  const mockUSDC = await MockUSDC.deploy(deployer.address);
  await mockUSDC.waitForDeployment();
  const mockUSDCAddress = await mockUSDC.getAddress();
  addressLine("MockUSDC", mockUSDCAddress, network.chainId);

  const WorkCredentialRegistry = await hre.ethers.getContractFactory("WorkCredentialRegistry");
  const registry = await WorkCredentialRegistry.deploy(deployer.address);
  await registry.waitForDeployment();
  const registryAddress = await registry.getAddress();
  addressLine("WorkCredentialRegistry", registryAddress, network.chainId);

  const ConfidentialWorkEscrow = await hre.ethers.getContractFactory("ConfidentialWorkEscrow");
  const escrow = await ConfidentialWorkEscrow.deploy(mockUSDCAddress, registryAddress);
  await escrow.waitForDeployment();
  const escrowAddress = await escrow.getAddress();
  addressLine("ConfidentialWorkEscrow", escrowAddress, network.chainId);

  const deployment = {
    network: hre.network.name,
    chainId: Number(network.chainId),
    deployer: deployer.address,
    demoClient,
    demoFreelancer,
    contracts: {
      MockUSDC: mockUSDCAddress,
      WorkCredentialRegistry: registryAddress,
      ConfidentialWorkEscrow: escrowAddress,
    },
  };

  writeDeployment(deployment);
  console.log(`Deployment file written: packages/contracts/deployments/${hre.network.name}.json`);

  await waitForTx(registry.setEscrow(escrowAddress), "Registry escrow permission", network.chainId);

  const demoMintAmount = hre.ethers.parseUnits("10000", 6);
  await waitForTx(mockUSDC.mint(demoClient, demoMintAmount), "Client payment token mint", network.chainId);
  if (demoClient.toLowerCase() !== deployer.address.toLowerCase()) {
    await waitForTx(mockUSDC.mint(deployer.address, demoMintAmount), "Deployer payment token mint", network.chainId);
  }

  writeDeployment(deployment);

  console.log(JSON.stringify(deployment, null, 2));

}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
