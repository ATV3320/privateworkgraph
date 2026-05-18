// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@fhenixprotocol/cofhe-contracts/FHE.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import "./WorkCredentialRegistry.sol";

contract ConfidentialWorkEscrow is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum AgreementStatus {
        Created,
        Accepted,
        Funded,
        Submitted,
        Approved,
        Cancelled
    }

    struct Agreement {
        uint256 id;
        address client;
        address freelancer;
        AgreementStatus status;
        string publicTitle;
        string publicCategory;
        string publicMetadataURI;
        uint64 createdAt;
        uint64 deadline;
        euint64 encryptedAmount;
        euint32 encryptedPrivateRating;
        string workProofURI;
        bytes32 workProofHash;
        bool credentialIssued;
        uint256 publicEscrowAmount;
    }

    IERC20 public immutable paymentToken;
    WorkCredentialRegistry public immutable credentialRegistry;
    uint256 public agreementCount;

    mapping(uint256 => Agreement) private agreements;
    mapping(address => uint256[]) private clientAgreementIds;
    mapping(address => uint256[]) private freelancerAgreementIds;

    event AgreementCreated(
        uint256 indexed agreementId,
        address indexed client,
        address indexed freelancer,
        string publicTitle
    );
    event AgreementAccepted(uint256 indexed agreementId);
    event AgreementFunded(uint256 indexed agreementId);
    event WorkSubmitted(uint256 indexed agreementId, bytes32 workProofHash);
    event WorkApproved(uint256 indexed agreementId);
    event CredentialIssued(uint256 indexed agreementId, address indexed freelancer);

    error InvalidAddress();
    error InvalidAgreement();
    error InvalidStatus();
    error OnlyClient();
    error OnlyFreelancer();
    error OnlyAgreementParty();
    error EmptyPublicTitle();
    error InvalidEscrowAmount();

    constructor(address paymentToken_, address credentialRegistry_) {
        if (paymentToken_ == address(0) || credentialRegistry_ == address(0)) revert InvalidAddress();
        paymentToken = IERC20(paymentToken_);
        credentialRegistry = WorkCredentialRegistry(credentialRegistry_);
    }

    function createAgreement(
        address freelancer,
        string calldata publicTitle,
        string calldata publicCategory,
        string calldata publicMetadataURI,
        uint64 deadline,
        InEuint64 calldata encryptedAmount
    ) external returns (uint256 agreementId) {
        if (freelancer == address(0) || freelancer == msg.sender) revert InvalidAddress();
        if (bytes(publicTitle).length == 0) revert EmptyPublicTitle();

        agreementId = ++agreementCount;
        Agreement storage agreement = agreements[agreementId];
        agreement.id = agreementId;
        agreement.client = msg.sender;
        agreement.freelancer = freelancer;
        agreement.status = AgreementStatus.Created;
        agreement.publicTitle = publicTitle;
        agreement.publicCategory = publicCategory;
        agreement.publicMetadataURI = publicMetadataURI;
        agreement.createdAt = uint64(block.timestamp);
        agreement.deadline = deadline;
        agreement.encryptedAmount = FHE.asEuint64(encryptedAmount);

        FHE.allowThis(agreement.encryptedAmount);
        FHE.allow(agreement.encryptedAmount, msg.sender);
        FHE.allow(agreement.encryptedAmount, freelancer);
        FHE.allow(agreement.encryptedAmount, address(credentialRegistry));

        clientAgreementIds[msg.sender].push(agreementId);
        freelancerAgreementIds[freelancer].push(agreementId);

        emit AgreementCreated(agreementId, msg.sender, freelancer, publicTitle);
    }

    function acceptAgreement(uint256 agreementId) external {
        Agreement storage agreement = _agreement(agreementId);
        if (msg.sender != agreement.freelancer) revert OnlyFreelancer();
        if (agreement.status != AgreementStatus.Created) revert InvalidStatus();

        agreement.status = AgreementStatus.Accepted;
        emit AgreementAccepted(agreementId);
    }

    function fundAgreement(uint256 agreementId, uint256 publicEscrowAmount) external nonReentrant {
        Agreement storage agreement = _agreement(agreementId);
        if (msg.sender != agreement.client) revert OnlyClient();
        if (agreement.status != AgreementStatus.Accepted) revert InvalidStatus();
        if (publicEscrowAmount == 0) revert InvalidEscrowAmount();

        agreement.publicEscrowAmount = publicEscrowAmount;
        agreement.status = AgreementStatus.Funded;

        paymentToken.safeTransferFrom(msg.sender, address(this), publicEscrowAmount);

        emit AgreementFunded(agreementId);
    }

    function submitWork(uint256 agreementId, string calldata workProofURI, bytes32 workProofHash) external {
        Agreement storage agreement = _agreement(agreementId);
        if (msg.sender != agreement.freelancer) revert OnlyFreelancer();
        if (agreement.status != AgreementStatus.Funded) revert InvalidStatus();

        agreement.workProofURI = workProofURI;
        agreement.workProofHash = workProofHash;
        agreement.status = AgreementStatus.Submitted;

        emit WorkSubmitted(agreementId, workProofHash);
    }

    function approveWork(uint256 agreementId, InEuint32 calldata encryptedPrivateRating) external nonReentrant {
        Agreement storage agreement = _agreement(agreementId);
        if (msg.sender != agreement.client) revert OnlyClient();
        if (agreement.status != AgreementStatus.Submitted) revert InvalidStatus();

        agreement.encryptedPrivateRating = FHE.asEuint32(encryptedPrivateRating);
        FHE.allowThis(agreement.encryptedPrivateRating);
        FHE.allow(agreement.encryptedPrivateRating, msg.sender);
        FHE.allow(agreement.encryptedPrivateRating, agreement.freelancer);
        FHE.allow(agreement.encryptedPrivateRating, address(credentialRegistry));

        agreement.status = AgreementStatus.Approved;
        agreement.credentialIssued = true;

        credentialRegistry.recordCredential(
            agreement.freelancer,
            agreementId,
            agreement.encryptedAmount,
            agreement.encryptedPrivateRating
        );

        paymentToken.safeTransfer(agreement.freelancer, agreement.publicEscrowAmount);

        emit WorkApproved(agreementId);
        emit CredentialIssued(agreementId, agreement.freelancer);
    }

    function getAgreementPublic(uint256 agreementId)
        external
        view
        returns (uint256 id, AgreementStatus status, bool credentialIssued)
    {
        Agreement storage agreement = _agreement(agreementId);
        return (agreement.id, agreement.status, agreement.credentialIssued);
    }

    function getAgreementForParty(uint256 agreementId)
        external
        view
        returns (
            uint256 id,
            address client,
            address freelancer,
            AgreementStatus status,
            string memory publicTitle,
            string memory publicCategory,
            string memory publicMetadataURI,
            uint64 createdAt,
            uint64 deadline,
            string memory workProofURI,
            bytes32 workProofHash,
            bool credentialIssued,
            uint256 publicEscrowAmount
        )
    {
        Agreement storage agreement = _agreement(agreementId);
        if (msg.sender != agreement.client && msg.sender != agreement.freelancer) revert OnlyAgreementParty();

        return (
            agreement.id,
            agreement.client,
            agreement.freelancer,
            agreement.status,
            agreement.publicTitle,
            agreement.publicCategory,
            agreement.publicMetadataURI,
            agreement.createdAt,
            agreement.deadline,
            agreement.workProofURI,
            agreement.workProofHash,
            agreement.credentialIssued,
            agreement.publicEscrowAmount
        );
    }

    function getEncryptedAmount(uint256 agreementId) external view returns (euint64) {
        Agreement storage agreement = _agreement(agreementId);
        if (msg.sender != agreement.client && msg.sender != agreement.freelancer) revert OnlyAgreementParty();
        return agreement.encryptedAmount;
    }

    function getClientAgreementIds(address client) external view returns (uint256[] memory) {
        if (msg.sender != client) revert OnlyClient();
        return clientAgreementIds[client];
    }

    function getFreelancerAgreementIds(address freelancer) external view returns (uint256[] memory) {
        if (msg.sender != freelancer) revert OnlyFreelancer();
        return freelancerAgreementIds[freelancer];
    }

    function _agreement(uint256 agreementId) private view returns (Agreement storage agreement) {
        agreement = agreements[agreementId];
        if (agreement.id == 0) revert InvalidAgreement();
    }
}
