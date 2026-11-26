// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IRoleManagerForDocuments {
    function isProfessor(address user) external view returns (bool);
}

/**
 * @title DocumentRegistry
 * @notice Stores hashes of academic documents so their integrity can be verified later.
 * @dev The actual file stays off-chain. Only the file hash and metadata are stored on-chain.
 */
contract DocumentRegistry {
    struct Document {
        uint256 id;
        bytes32 fileHash;
        string fileName;
        string targetGroup;
        uint256 timestamp;
        address uploader;
    }

    IRoleManagerForDocuments public roleManager;

    uint256 private nextDocumentId;

    mapping(uint256 => Document) private documents;

    event DocumentRegistered(
        uint256 indexed documentId,
        bytes32 indexed fileHash,
        string fileName,
        string targetGroup,
        uint256 timestamp,
        address indexed uploader
    );

    constructor(address roleManagerAddress) {
        require(roleManagerAddress != address(0), "Invalid RoleManager address");
        roleManager = IRoleManagerForDocuments(roleManagerAddress);
    }

    /**
     * @notice Registers a document hash on-chain.
     * @param fileHash SHA-256 or keccak-compatible bytes32 hash of the document.
     * @param fileName Name of the uploaded file.
     * @param targetGroup Target group, for example MF1, MF2, or all.
     */
    function register(
        bytes32 fileHash,
        string calldata fileName,
        string calldata targetGroup
    ) external returns (uint256) {
        require(roleManager.isProfessor(msg.sender), "Only professor can register documents");
        require(fileHash != bytes32(0), "Invalid file hash");
        require(bytes(fileName).length > 0, "File name cannot be empty");
        require(bytes(targetGroup).length > 0, "Target group cannot be empty");

        uint256 documentId = nextDocumentId;

        documents[documentId] = Document({
            id: documentId,
            fileHash: fileHash,
            fileName: fileName,
            targetGroup: targetGroup,
            timestamp: block.timestamp,
            uploader: msg.sender
        });

        nextDocumentId++;

        emit DocumentRegistered(
            documentId,
            fileHash,
            fileName,
            targetGroup,
            block.timestamp,
            msg.sender
        );

        return documentId;
    }

    /**
     * @notice Verifies that a given hash matches the stored document hash.
     */
    function verifyDocument(uint256 documentId, bytes32 fileHash) external view returns (bool) {
        require(documentId < nextDocumentId, "Document does not exist");
        return documents[documentId].fileHash == fileHash;
    }

    /**
     * @notice Returns one document by ID.
     */
    function getDocument(uint256 documentId) external view returns (Document memory) {
        require(documentId < nextDocumentId, "Document does not exist");
        return documents[documentId];
    }

    /**
     * @notice Returns total number of registered documents.
     */
    function getDocumentCount() external view returns (uint256) {
        return nextDocumentId;
    }
}