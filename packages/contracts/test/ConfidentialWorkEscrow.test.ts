import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { Encryptable, FheTypes } from "@cofhe/sdk";
import { expect } from "chai";
import hre from "hardhat";

const TASK_COFHE_MOCKS_DEPLOY = "task:cofhe-mocks:deploy";
const USDC_DECIMALS = 6n;
const MILESTONE_AMOUNT = 500n * 10n ** USDC_DECIMALS;

describe("ConfidentialWorkEscrow", function () {
  async function deployFixture() {
    await hre.run(TASK_COFHE_MOCKS_DEPLOY);

    const [deployer, client, freelancer, outsider] = await hre.ethers.getSigners();

    const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
    const mockUSDC = await MockUSDC.connect(deployer).deploy(deployer.address);

    const Registry = await hre.ethers.getContractFactory("WorkCredentialRegistry");
    const registry = await Registry.connect(deployer).deploy(deployer.address);

    const Escrow = await hre.ethers.getContractFactory("ConfidentialWorkEscrow");
    const escrow = await Escrow.connect(deployer).deploy(await mockUSDC.getAddress(), await registry.getAddress());

    await registry.connect(deployer).setEscrow(await escrow.getAddress());
    await mockUSDC.connect(deployer).mint(client.address, 5_000n * 10n ** USDC_DECIMALS);

    const clientCofhe = await hre.cofhe.createClientWithBatteries(client);
    const freelancerCofhe = await hre.cofhe.createClientWithBatteries(freelancer);
    const outsiderCofhe = await hre.cofhe.createClientWithBatteries(outsider);

    return { deployer, client, freelancer, outsider, mockUSDC, registry, escrow, clientCofhe, freelancerCofhe, outsiderCofhe };
  }

  async function createAgreementFixture() {
    const fixture = await deployFixture();
    const { escrow, client, freelancer, clientCofhe } = fixture;

    const [encryptedAmount] = await clientCofhe
      .encryptInputs([Encryptable.uint64(MILESTONE_AMOUNT)])
      .execute();

    const deadline = BigInt(Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60);
    await escrow
      .connect(client)
      .createAgreement(
        freelancer.address,
        "Private landing page milestone",
        "Web Development",
        "demo://agreement/1",
        deadline,
        encryptedAmount,
      );

    return fixture;
  }

  it("creates an agreement with an encrypted amount and no plaintext salary events", async function () {
    const { escrow, client, freelancer, clientCofhe, outsider } = await deployFixture();
    const [encryptedAmount] = await clientCofhe
      .encryptInputs([Encryptable.uint64(MILESTONE_AMOUNT)])
      .execute();

    const tx = await escrow
      .connect(client)
      .createAgreement(
        freelancer.address,
        "Private landing page milestone",
        "Web Development",
        "demo://agreement/1",
        0,
        encryptedAmount,
      );

    await expect(tx)
      .to.emit(escrow, "AgreementCreated")
      .withArgs(1n, client.address, freelancer.address, "Private landing page milestone");

    const publicAgreement = await escrow.getAgreementPublic(1);
    expect(publicAgreement.status).to.equal(0n);
    expect(publicAgreement.credentialIssued).to.equal(false);

    await expect(escrow.connect(outsider).getAgreementForParty(1)).to.be.revertedWithCustomError(
      escrow,
      "OnlyAgreementParty",
    );
    await expect(escrow.connect(outsider).getClientAgreementIds(client.address)).to.be.revertedWithCustomError(
      escrow,
      "OnlyClient",
    );
    await expect(escrow.connect(outsider).getFreelancerAgreementIds(freelancer.address)).to.be.revertedWithCustomError(
      escrow,
      "OnlyFreelancer",
    );

    expect(await escrow.connect(client).getClientAgreementIds(client.address)).to.deep.equal([1n]);
    expect(await escrow.connect(freelancer).getFreelancerAgreementIds(freelancer.address)).to.deep.equal([1n]);

    await expect(escrow.connect(outsider).getEncryptedAmount(1)).to.be.revertedWithCustomError(
      escrow,
      "OnlyAgreementParty",
    );
  });

  it("runs the full Wave 1 escrow and private credential flow", async function () {
    const { escrow, registry, mockUSDC, client, freelancer, outsider, clientCofhe, freelancerCofhe } = await loadFixture(createAgreementFixture);

    await expect(escrow.connect(outsider).acceptAgreement(1)).to.be.revertedWithCustomError(escrow, "OnlyFreelancer");
    await expect(escrow.connect(freelancer).acceptAgreement(1)).to.emit(escrow, "AgreementAccepted").withArgs(1n);

    await mockUSDC.connect(client).approve(await escrow.getAddress(), MILESTONE_AMOUNT);
    await expect(escrow.connect(client).fundAgreement(1, MILESTONE_AMOUNT)).to.emit(escrow, "AgreementFunded").withArgs(1n);

    const proofHash = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("demo proof"));
    await expect(escrow.connect(freelancer).submitWork(1, "demo://proof/1", proofHash))
      .to.emit(escrow, "WorkSubmitted")
      .withArgs(1n, proofHash);

    const [encryptedRating] = await clientCofhe.encryptInputs([Encryptable.uint32(5n)]).execute();

    await expect(escrow.connect(outsider).approveWork(1, encryptedRating)).to.be.revertedWithCustomError(escrow, "OnlyClient");
    await expect(escrow.connect(client).approveWork(1, encryptedRating))
      .to.emit(escrow, "WorkApproved")
      .withArgs(1n)
      .and.to.emit(escrow, "CredentialIssued")
      .withArgs(1n, freelancer.address);

    const publicAgreement = await escrow.getAgreementPublic(1);
    expect(publicAgreement.status).to.equal(4n);
    expect(publicAgreement.credentialIssued).to.equal(true);
    expect(await mockUSDC.balanceOf(freelancer.address)).to.equal(MILESTONE_AMOUNT);

    const publicProfile = await registry.getPublicProfile(freelancer.address);
    expect(publicProfile.completedAgreements).to.equal(1n);
    expect(publicProfile.hasPrivateCredential).to.equal(true);

    const encryptedAgreementAmount = await escrow.connect(freelancer).getEncryptedAmount(1);
    const decryptedAgreementAmount = await freelancerCofhe
      .decryptForView(encryptedAgreementAmount, FheTypes.Uint64)
      .execute();
    expect(decryptedAgreementAmount).to.equal(MILESTONE_AMOUNT);

    const encryptedTotalEarned = await registry.connect(freelancer).getEncryptedTotalEarned(freelancer.address);
    const decryptedTotalEarned = await freelancerCofhe
      .decryptForView(encryptedTotalEarned, FheTypes.Uint64)
      .execute();
    expect(decryptedTotalEarned).to.equal(MILESTONE_AMOUNT);

    await expect(registry.connect(outsider).getEncryptedTotalEarned(freelancer.address)).to.be.revertedWithCustomError(
      registry,
      "OnlyProfileOwner",
    );
  });
});
