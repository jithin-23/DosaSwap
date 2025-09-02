// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "forge-std/Script.sol";
import "../src/mocks/TokenA.sol";
import "../src/mocks/TokenB.sol";


contract Deploy is Script {
    function run() external {
        // Load deployer private key from environment (foundry.toml or env)
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");

        vm.startBroadcast(deployerPrivateKey);

        // 1️⃣ Deploy TokenA
        TokenA tka = new TokenA();
        console.log("TokenA deployed at:", address(tka));

        TokenB tkb = new TokenB();
        console.log("TokenB deployed at:", address(tkb));

        vm.stopBroadcast();
    }
}
