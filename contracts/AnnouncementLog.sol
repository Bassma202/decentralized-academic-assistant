// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IRoleManager {
    function isProfessor(address user) external view returns (bool);
}

/**
 * @title AnnouncementLog
 * @notice Stores critical academic announcements on-chain using content hashes.
 * @dev The full announcement text stays off-chain. The hash, metadata, publisher, and timestamp stay on-chain.
 */
contract AnnouncementLog {
    struct Announcement {
        uint256 id;
        bytes32 contentHash;
        string category;
        string targetGroup;
        uint256 timestamp;
        address publisher;
    }

    IRoleManager public roleManager;

    uint256 private nextAnnouncementId;

    mapping(uint256 => Announcement) private announcements;

    event AnnouncementPublished(
        uint256 indexed announcementId,
        bytes32 indexed contentHash,
        string category,
        string targetGroup,
        uint256 timestamp,
        address indexed publisher
    );

    constructor(address roleManagerAddress) {
        require(roleManagerAddress != address(0), "Invalid RoleManager address");
        roleManager = IRoleManager(roleManagerAddress);
    }

    /**
     * @notice Publishes an announcement hash on-chain.
     * @param contentHash Hash of the announcement content.
     * @param category Type of announcement, for example exam, homework, schedule.
     * @param targetGroup Target group, for example MF1, MF2, or all.
     */
    function publish(
        bytes32 contentHash,
        string calldata category,
        string calldata targetGroup
    ) external returns (uint256) {
        require(roleManager.isProfessor(msg.sender), "Only professor can publish");
        require(contentHash != bytes32(0), "Invalid content hash");
        require(bytes(category).length > 0, "Category cannot be empty");
        require(bytes(targetGroup).length > 0, "Target group cannot be empty");

        uint256 announcementId = nextAnnouncementId;

        announcements[announcementId] = Announcement({
            id: announcementId,
            contentHash: contentHash,
            category: category,
            targetGroup: targetGroup,
            timestamp: block.timestamp,
            publisher: msg.sender
        });

        nextAnnouncementId++;

        emit AnnouncementPublished(
            announcementId,
            contentHash,
            category,
            targetGroup,
            block.timestamp,
            msg.sender
        );

        return announcementId;
    }

    /**
     * @notice Verifies that a given hash matches the stored on-chain announcement hash.
     */
    function verify(uint256 announcementId, bytes32 contentHash) external view returns (bool) {
        require(announcementId < nextAnnouncementId, "Announcement does not exist");
        return announcements[announcementId].contentHash == contentHash;
    }

    /**
     * @notice Returns one announcement by ID.
     */
    function getAnnouncement(uint256 announcementId) external view returns (Announcement memory) {
        require(announcementId < nextAnnouncementId, "Announcement does not exist");
        return announcements[announcementId];
    }

    /**
     * @notice Returns the total number of announcements.
     */
    function getAnnouncementCount() external view returns (uint256) {
        return nextAnnouncementId;
    }
}