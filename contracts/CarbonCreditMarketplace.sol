// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ICarbonCredit {
    function transferCredits(address to, uint256 amount) external;
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

contract CarbonCreditMarketplace {
    struct Listing {
        uint256 id;
        address seller;
        uint256 amountAvailable;
        uint256 pricePerCreditWei;
        string description;
        bool active;
    }

    ICarbonCredit public immutable carbonCredit;
    uint256 public nextListingId = 1;

    mapping(uint256 => Listing) public listings;
    mapping(address => uint256[]) private sellerListingIds;

    bool private locked;

    event ListingCreated(
        uint256 indexed listingId,
        address indexed seller,
        uint256 amount,
        uint256 pricePerCreditWei,
        string description
    );
    event CreditsPurchased(
        uint256 indexed listingId,
        address indexed buyer,
        uint256 amount,
        uint256 totalCostWei
    );
    event ListingCancelled(uint256 indexed listingId, address indexed seller, uint256 refundedCredits);

    modifier nonReentrant() {
        require(!locked, "Reentrancy blocked");
        locked = true;
        _;
        locked = false;
    }

    constructor(address carbonCreditAddress) {
        require(carbonCreditAddress != address(0), "Invalid carbon credit address");
        carbonCredit = ICarbonCredit(carbonCreditAddress);
    }

    function createListing(
        uint256 amount,
        uint256 pricePerCreditWei,
        string calldata description
    ) external nonReentrant returns (uint256 listingId) {
        require(amount > 0, "Amount must be > 0");
        require(pricePerCreditWei > 0, "Price must be > 0");

        bool transferred = carbonCredit.transferFrom(msg.sender, address(this), amount);
        require(transferred, "Escrow transfer failed");

        listingId = nextListingId;
        nextListingId += 1;

        listings[listingId] = Listing({
            id: listingId,
            seller: msg.sender,
            amountAvailable: amount,
            pricePerCreditWei: pricePerCreditWei,
            description: description,
            active: true
        });

        sellerListingIds[msg.sender].push(listingId);

        emit ListingCreated(listingId, msg.sender, amount, pricePerCreditWei, description);
    }

    function buyCredits(uint256 listingId, uint256 amount) external payable nonReentrant {
        Listing storage listing = listings[listingId];

        require(listing.id != 0, "Listing not found");
        require(listing.active, "Listing inactive");
        require(amount > 0, "Amount must be > 0");
        require(amount <= listing.amountAvailable, "Insufficient listed amount");

        uint256 totalCostWei = amount * listing.pricePerCreditWei;
        require(msg.value == totalCostWei, "Incorrect ETH value");

        listing.amountAvailable -= amount;
        if (listing.amountAvailable == 0) {
            listing.active = false;
        }

        carbonCredit.transferCredits(msg.sender, amount);

        (bool sent, ) = payable(listing.seller).call{value: totalCostWei}("");
        require(sent, "ETH payout failed");

        emit CreditsPurchased(listingId, msg.sender, amount, totalCostWei);
    }

    function cancelListing(uint256 listingId) external nonReentrant {
        Listing storage listing = listings[listingId];

        require(listing.id != 0, "Listing not found");
        require(listing.active, "Listing inactive");
        require(listing.seller == msg.sender, "Only seller can cancel");

        uint256 refundCredits = listing.amountAvailable;
        listing.amountAvailable = 0;
        listing.active = false;

        carbonCredit.transferCredits(msg.sender, refundCredits);

        emit ListingCancelled(listingId, msg.sender, refundCredits);
    }

    function totalListings() external view returns (uint256) {
        return nextListingId - 1;
    }

    function getSellerListingIds(address seller) external view returns (uint256[] memory) {
        return sellerListingIds[seller];
    }

    receive() external payable {
        revert("Use buyCredits");
    }
}
