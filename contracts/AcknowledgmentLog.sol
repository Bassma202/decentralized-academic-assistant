// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IRoleManagerForAcknowledgments {
    function isStudent(address user) external view returns (bool);
    function getGroup(address user) external view returns (string memory);
}

interface IAnnouncementLog {
    struct Announcement {
        uint256 id;
        bytes32 contentHash;
        string category;
        string targetGroup;
        uint256 timestamp;
        address publisher;
    }

    function getAnnouncement(uint256 announcementId) external view returns (Announcement memory);
}

/**
 * @title AcknowledgmentLog
 * @notice Records cryptographic proof that a student has seen an announcement.
 * @dev Each acknowledgment is a signed blockchain transaction from the student's wallet.
 */
contract AcknowledgmentLog {
    IRoleManagerForAcknowledgments public roleManager;
    IAnnouncementLog public announcementLog;

    mapping(uint256 => mapping(address => bool)) private acknowledged;
    mapping(uint256 => mapping(address => uint256)) private acknowledgmentTimes;

    event Acknowledged(
        uint256 indexed announcementId,
        address indexed student,
        uint256 timestamp
    );

    constructor(address roleManagerAddress, address announcementLogAddress) {
        require(roleManagerAddress != address(0), "Invalid RoleManager address");
        require(announcementLogAddress != address(0), "Invalid AnnouncementLog address");

        roleManager = IRoleManagerForAcknowledgments(roleManagerAddress);
        announcementLog = IAnnouncementLog(announcementLogAddress);
    }

    /**
     * @notice Student acknowledges that they have read an announcement.
     * @param announcementId The ID of the announcement to acknowledge.
     */
    function acknowledge(uint256 announcementId) external {
        require(roleManager.isStudent(msg.sender), "Only students can acknowledge");
        require(!acknowledged[announcementId][msg.sender], "Already acknowledged");

        IAnnouncementLog.Announcement memory announcement =
            announcementLog.getAnnouncement(announcementId);

        string memory studentGroup = roleManager.getGroup(msg.sender);

        require(
            _sameString(announcement.targetGroup, "all") ||
            _sameString(announcement.targetGroup, studentGroup),
            "Student not in target group"
        );

        acknowledged[announcementId][msg.sender] = true;
        acknowledgmentTimes[announcementId][msg.sender] = block.timestamp;

        emit Acknowledged(announcementId, msg.sender, block.timestamp);
    }

    /**
     * @notice Checks whether a student acknowledged an announcement.
     */
    function hasAcknowledged(
        uint256 announcementId,
        address student
    ) external view returns (bool) {
        return acknowledged[announcementId][student];
    }

    /**
     * @notice Returns the timestamp when a student acknowledged an announcement.
     */
    function getAcknowledgmentTime(
        uint256 announcementId,
        address student
    ) external view returns (uint256) {
        require(acknowledged[announcementId][student], "No acknowledgment found");
        return acknowledgmentTimes[announcementId][student];
    }

    function _sameString(
        string memory a,
        string memory b
    ) private pure returns (bool) {
        return keccak256(bytes(a)) == keccak256(bytes(b));
    }
}