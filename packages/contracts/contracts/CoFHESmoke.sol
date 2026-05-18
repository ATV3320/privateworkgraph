// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@fhenixprotocol/cofhe-contracts/FHE.sol";

contract CoFHESmoke {
    euint64 private storedValue;

    event EncryptedValueStored(address indexed writer, address indexed permittedViewer);

    constructor() {
        storedValue = FHE.asEuint64(0);
        FHE.allowThis(storedValue);
    }

    function storeEncryptedUint(InEuint64 calldata encryptedValue, address permittedViewer) external {
        storedValue = FHE.asEuint64(encryptedValue);

        FHE.allowThis(storedValue);
        FHE.allowSender(storedValue);
        FHE.allow(storedValue, permittedViewer);

        emit EncryptedValueStored(msg.sender, permittedViewer);
    }

    function getEncryptedValue() external view returns (euint64) {
        return storedValue;
    }
}
