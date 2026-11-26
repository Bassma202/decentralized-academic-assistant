// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title RoleManager
 * @notice Manages academic roles and group membership for wallet addresses.
 * @dev This contract is the identity and access-control layer of the project.
 */
contract RoleManager is AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant PROFESSOR_ROLE = keccak256("PROFESSOR_ROLE");
    bytes32 public constant STUDENT_ROLE = keccak256("STUDENT_ROLE");

    mapping(address => bytes32) private userRoles;
    mapping(address => string) private userGroups;

    event RoleAssigned(address indexed user, bytes32 indexed role);
    event GroupAssigned(address indexed user, string groupName);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);

        userRoles[msg.sender] = ADMIN_ROLE;
        userGroups[msg.sender] = "admin";
    }

    function assignRole(address user, bytes32 role) external onlyRole(ADMIN_ROLE) {
        require(user != address(0), "Invalid user address");
        require(
            role == ADMIN_ROLE || role == PROFESSOR_ROLE || role == STUDENT_ROLE,
            "Invalid academic role"
        );

        bytes32 previousRole = userRoles[user];

        if (previousRole != bytes32(0)) {
            _revokeRole(previousRole, user);
        }

        userRoles[user] = role;
        _grantRole(role, user);

        emit RoleAssigned(user, role);
    }

    function assignGroup(address user, string calldata groupName) external onlyRole(ADMIN_ROLE) {
        require(user != address(0), "Invalid user address");
        require(bytes(groupName).length > 0, "Group cannot be empty");

        userGroups[user] = groupName;

        emit GroupAssigned(user, groupName);
    }

    function getRole(address user) external view returns (bytes32) {
        return userRoles[user];
    }

    function getGroup(address user) external view returns (string memory) {
        return userGroups[user];
    }

    function isAdmin(address user) external view returns (bool) {
        return hasRole(ADMIN_ROLE, user);
    }

    function isProfessor(address user) external view returns (bool) {
        return hasRole(PROFESSOR_ROLE, user);
    }

    function isStudent(address user) external view returns (bool) {
        return hasRole(STUDENT_ROLE, user);
    }
}