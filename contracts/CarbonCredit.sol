// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract CarbonCredit {
	address public immutable owner;
	uint256 private nextActivityId = 1;

	struct Activity {
		uint256 id;
		address user;
		string description;
		bool verified;
	}

	mapping(uint256 => Activity) public activities;
	mapping(address => uint256) private creditBalances;
	mapping(address => mapping(address => uint256)) private allowances;

	event ActivityRegistered(uint256 indexed id, address indexed user, string description);
	event ActivityVerified(uint256 indexed id, address indexed user, uint256 creditsMinted);
	event CreditsTransferred(address indexed from, address indexed to, uint256 amount);
	event CreditsRetired(address indexed user, uint256 amount);
	event Approval(address indexed owner, address indexed spender, uint256 amount);

	modifier onlyOwner() {
		require(msg.sender == owner, "Only owner can call");
		_;
	}

	constructor() {
		owner = msg.sender;
	}

	function registerActivity(string calldata description) external returns (uint256 activityId) {
		require(bytes(description).length > 0, "Description required");

		activityId = nextActivityId;
		nextActivityId += 1;

		activities[activityId] = Activity({
			id: activityId,
			user: msg.sender,
			description: description,
			verified: false
		});

		emit ActivityRegistered(activityId, msg.sender, description);
	}

	function verifyActivity(uint256 activityId, uint256 creditsToMint) external onlyOwner {
		require(creditsToMint > 0, "Credits must be > 0");

		Activity storage activity = activities[activityId];
		require(activity.id != 0, "Activity not found");
		require(!activity.verified, "Already verified");

		activity.verified = true;
		creditBalances[activity.user] += creditsToMint;

		emit ActivityVerified(activityId, activity.user, creditsToMint);
	}

	function transferCredits(address to, uint256 amount) external {
		require(to != address(0), "Invalid recipient");
		require(amount > 0, "Amount must be > 0");

		uint256 senderBalance = creditBalances[msg.sender];
		require(senderBalance >= amount, "Insufficient credits");

		unchecked {
			creditBalances[msg.sender] = senderBalance - amount;
		}
		creditBalances[to] += amount;

		emit CreditsTransferred(msg.sender, to, amount);
	}

	function approve(address spender, uint256 amount) external returns (bool) {
		require(spender != address(0), "Invalid spender");

		allowances[msg.sender][spender] = amount;
		emit Approval(msg.sender, spender, amount);

		return true;
	}

	function allowance(address activityUser, address spender) external view returns (uint256) {
		return allowances[activityUser][spender];
	}

	function transferFrom(address from, address to, uint256 amount) external returns (bool) {
		require(from != address(0), "Invalid sender");
		require(to != address(0), "Invalid recipient");
		require(amount > 0, "Amount must be > 0");

		uint256 currentAllowance = allowances[from][msg.sender];
		require(currentAllowance >= amount, "Allowance exceeded");

		uint256 fromBalance = creditBalances[from];
		require(fromBalance >= amount, "Insufficient credits");

		unchecked {
			allowances[from][msg.sender] = currentAllowance - amount;
			creditBalances[from] = fromBalance - amount;
		}
		creditBalances[to] += amount;

		emit Approval(from, msg.sender, allowances[from][msg.sender]);
		emit CreditsTransferred(from, to, amount);

		return true;
	}

	function balanceOf(address user) external view returns (uint256) {
		return creditBalances[user];
	}

	function myBalance() external view returns (uint256) {
		return creditBalances[msg.sender];
	}

	function retireCredits(uint256 amount) external {
		require(amount > 0, "Amount must be > 0");

		uint256 userBalance = creditBalances[msg.sender];
		require(userBalance >= amount, "Insufficient credits");

		unchecked {
			creditBalances[msg.sender] = userBalance - amount;
		}

		emit CreditsRetired(msg.sender, amount);
	}
}
