import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { Encryptable, FheTypes } from "@cofhe/sdk";
import { expect } from "chai";
import hre from "hardhat";

const TASK_COFHE_MOCKS_DEPLOY = "task:cofhe-mocks:deploy";

describe("CoFHESmoke", function () {
  async function deployFixture() {
    await hre.run(TASK_COFHE_MOCKS_DEPLOY);

    const [deployer, writer, permittedViewer, outsider] = await hre.ethers.getSigners();
    const Smoke = await hre.ethers.getContractFactory("CoFHESmoke");
    const smoke = await Smoke.connect(deployer).deploy();

    const writerClient = await hre.cofhe.createClientWithBatteries(writer);
    const viewerClient = await hre.cofhe.createClientWithBatteries(permittedViewer);
    const outsiderClient = await hre.cofhe.createClientWithBatteries(outsider);

    return { smoke, writer, permittedViewer, writerClient, viewerClient, outsiderClient };
  }

  it("stores an encrypted uint64 and lets only permitted users decrypt it in mocks", async function () {
    const { smoke, writer, permittedViewer, writerClient, viewerClient, outsiderClient } = await loadFixture(deployFixture);

    const [encryptedValue] = await writerClient
      .encryptInputs([Encryptable.uint64(12345n)])
      .execute();

    await smoke.connect(writer).storeEncryptedUint(encryptedValue, permittedViewer.address);

    const ciphertextHandle = await smoke.getEncryptedValue();
    const writerPlaintext = await writerClient
      .decryptForView(ciphertextHandle, FheTypes.Uint64)
      .execute();
    const viewerPlaintext = await viewerClient
      .decryptForView(ciphertextHandle, FheTypes.Uint64)
      .execute();

    expect(writerPlaintext).to.equal(12345n);
    expect(viewerPlaintext).to.equal(12345n);

    let outsiderWasRejected = false;
    try {
      await outsiderClient.decryptForView(ciphertextHandle, FheTypes.Uint64).execute();
    } catch {
      outsiderWasRejected = true;
    }

    expect(outsiderWasRejected).to.equal(true);
  });
});
