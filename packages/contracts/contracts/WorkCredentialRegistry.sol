// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@fhenixprotocol/cofhe-contracts/FHE.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract WorkCredentialRegistry is Ownable {
    struct FreelancerProfile {
        uint256 completedAgreements;
        euint64 encryptedTotalEarned;
        euint32 encryptedReputationScore;
        bool exists;
        bool hasPrivateCredential;
    }

    mapping(address => FreelancerProfile) private profiles;
    address public escrow;

    event EscrowUpdated(address indexed escrow);
    event CredentialIssued(uint256 indexed agreementId, address indexed freelancer);

    error OnlyEscrow();
    error OnlyProfileOwner();
    error InvalidAddress();

    constructor(address initialOwner) Ownable(initialOwner) {}

    modifier onlyEscrow() {
        if (msg.sender != escrow) revert OnlyEscrow();
        _;
    }

    function setEscrow(address escrow_) external onlyOwner {
        if (escrow_ == address(0)) revert InvalidAddress();
        escrow = escrow_;
        emit EscrowUpdated(escrow_);
    }

    function recordCredential(
        address freelancer,
        uint256 agreementId,
        euint64 encryptedAmount,
        euint32 encryptedPrivateRating
    ) external onlyEscrow {
        if (freelancer == address(0)) revert InvalidAddress();

        FreelancerProfile storage profile = profiles[freelancer];

        if (!profile.exists) {
            profile.encryptedTotalEarned = FHE.asEuint64(0);
            profile.encryptedReputationScore = FHE.asEuint32(0);
            profile.exists = true;
        }

        profile.completedAgreements += 1;
        profile.hasPrivateCredential = true;
        profile.encryptedTotalEarned = FHE.add(profile.encryptedTotalEarned, encryptedAmount);
        profile.encryptedReputationScore = FHE.add(profile.encryptedReputationScore, encryptedPrivateRating);

        FHE.allowThis(profile.encryptedTotalEarned);
        FHE.allowThis(profile.encryptedReputationScore);
        FHE.allow(profile.encryptedTotalEarned, freelancer);
        FHE.allow(profile.encryptedReputationScore, freelancer);

        emit CredentialIssued(agreementId, freelancer);
    }

    function getPublicProfile(address freelancer)
        external
        view
        returns (uint256 completedAgreements, bool exists, bool hasPrivateCredential)
    {
        FreelancerProfile storage profile = profiles[freelancer];
        return (profile.completedAgreements, profile.exists, profile.hasPrivateCredential);
    }

    function getEncryptedTotalEarned(address freelancer) external view returns (euint64) {
        if (msg.sender != freelancer) revert OnlyProfileOwner();
        return profiles[freelancer].encryptedTotalEarned;
    }

    function getEncryptedReputationScore(address freelancer) external view returns (euint32) {
        if (msg.sender != freelancer) revert OnlyProfileOwner();
        return profiles[freelancer].encryptedReputationScore;
    }
}
