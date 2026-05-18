import fs from "node:fs";
import path from "node:path";
import { Encryptable, FheTypes } from "@cofhe/sdk";
import hre from "hardhat";

const TASK_COFHE_MOCKS_DEPLOY = "task:cofhe-mocks:deploy";
const USDC_DECIMALS = 6n;
const MILESTONE_AMOUNT = 500n * 10n ** USDC_DECIMALS;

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

async function writeDeployment(deployment: Deployment) {
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(deploymentsDir, { recursive: true });
  fs.writeFileSync(path.join(deploymentsDir, `${hre.network.name}.json`), `${JSON.stringify(deployment, null, 2)}\n`);
}

async function deploymentHasCode(deployment: Deployment) {
  const codes = await Promise.all(
    Object.values(deployment.contracts).map((address) => hre.ethers.provider.getCode(address)),
  );

  return codes.every((code) => code !== "0x");
}

async function readDeployment(): Promise<Deployment | null> {
  const deploymentPath = path.join(__dirname, "..", "deployments", `${hre.network.name}.json`);
  if (!fs.existsSync(deploymentPath)) return null;

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8")) as Deployment;
  return (await deploymentHasCode(deployment)) ? deployment : null;
}

async function deployDemoContracts(): Promise<Deployment> {
  const network = await hre.ethers.provider.getNetwork();
  const [deployer, client, freelancer] = await hre.ethers.getSigners();

  const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
  const mockUSDC = await MockUSDC.deploy(deployer.address);
  await mockUSDC.waitForDeployment();

  const Registry = await hre.ethers.getContractFactory("WorkCredentialRegistry");
  const registry = await Registry.deploy(deployer.address);
  await registry.waitForDeployment();

  const Escrow = await hre.ethers.getContractFactory("ConfidentialWorkEscrow");
  const escrow = await Escrow.deploy(await mockUSDC.getAddress(), await registry.getAddress());
  await escrow.waitForDeployment();

  await registry.setEscrow(await escrow.getAddress());
  await mockUSDC.mint(client.address, 10_000n * 10n ** USDC_DECIMALS);

  const deployment = {
    network: hre.network.name,
    chainId: Number(network.chainId),
    deployer: deployer.address,
    demoClient: client.address,
    demoFreelancer: freelancer.address,
    contracts: {
      MockUSDC: await mockUSDC.getAddress(),
      WorkCredentialRegistry: await registry.getAddress(),
      ConfidentialWorkEscrow: await escrow.getAddress(),
    },
  };

  await writeDeployment(deployment);
  return deployment;
}

async function getOrDeployContracts() {
  return (await readDeployment()) ?? deployDemoContracts();
}

async function main() {
  const network = await hre.ethers.provider.getNetwork();
  if (network.chainId === 31337n) {
    await hre.run(TASK_COFHE_MOCKS_DEPLOY);
  }

  const [deployer, client, freelancer] = await hre.ethers.getSigners();
  const deployment = await getOrDeployContracts();

  const mockUSDC = await hre.ethers.getContractAt("MockUSDC", deployment.contracts.MockUSDC);
  const registry = await hre.ethers.getContractAt("WorkCredentialRegistry", deployment.contracts.WorkCredentialRegistry);
  const escrow = await hre.ethers.getContractAt("ConfidentialWorkEscrow", deployment.contracts.ConfidentialWorkEscrow);

  const clientBalance = await mockUSDC.balanceOf(client.address);
  if (clientBalance < MILESTONE_AMOUNT) {
    await mockUSDC.connect(deployer).mint(client.address, MILESTONE_AMOUNT * 2n);
  }

  const clientCofhe = await hre.cofhe.createClientWithBatteries(client);
  const freelancerCofhe = await hre.cofhe.createClientWithBatteries(freelancer);

  const [encryptedAmount] = await clientCofhe
    .encryptInputs([Encryptable.uint64(MILESTONE_AMOUNT)])
    .execute();

  await escrow
    .connect(client)
    .createAgreement(
      freelancer.address,
      "Demo encrypted landing page milestone",
      "Web Development",
      "demo://seed/agreement",
      BigInt(Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60),
      encryptedAmount,
    );

  const agreementId = await escrow.agreementCount();
  await escrow.connect(freelancer).acceptAgreement(agreementId);
  await mockUSDC.connect(client).approve(await escrow.getAddress(), MILESTONE_AMOUNT);
  await escrow.connect(client).fundAgreement(agreementId, MILESTONE_AMOUNT);
  await escrow
    .connect(freelancer)
    .submitWork(agreementId, "demo://seed/proof", hre.ethers.keccak256(hre.ethers.toUtf8Bytes("seed proof")));

  const [encryptedRating] = await clientCofhe.encryptInputs([Encryptable.uint32(5n)]).execute();
  await escrow.connect(client).approveWork(agreementId, encryptedRating);

  const encryptedTotalEarned = await registry.connect(freelancer).getEncryptedTotalEarned(freelancer.address);
  const decryptedTotalEarned = await freelancerCofhe
    .decryptForView(encryptedTotalEarned, FheTypes.Uint64)
    .execute();

  console.log(
    JSON.stringify(
      {
        agreementId: agreementId.toString(),
        client: client.address,
        freelancer: freelancer.address,
        contracts: deployment.contracts,
        publicEscrowAmount: MILESTONE_AMOUNT.toString(),
        decryptedFreelancerTotalEarned: decryptedTotalEarned.toString(),
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
