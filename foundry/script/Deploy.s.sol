// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "forge-std/Script.sol";
import "../src/Factory.sol";
import "../src/Router.sol";

/// @notice WMATIC based on OpenZeppelin ERC20 + deposit/withdraw
import "../src/WMATIC.sol";

contract Deploy is Script {
    function run() external {
        // Load deployer private key from environment (foundry.toml or env)
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");

        vm.startBroadcast(deployerPrivateKey);

        // 1️⃣ Deploy WMATIC
        WMATIC wmatic = new WMATIC();
        console.log("WMATIC deployed at:", address(wmatic));

        // 2️⃣ Deploy Factory (msg.sender is feeToSetter)
        Factory factory = new Factory(msg.sender);
        console.log("Factory deployed at:", address(factory));

        // 3️⃣ Deploy Router with Factory + WMATIC
        Router router = new Router(address(factory), address(wmatic));
        console.log("Router deployed at:", address(router));

        vm.stopBroadcast();
    }
}
