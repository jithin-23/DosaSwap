// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "forge-std/Script.sol";
import "forge-std/console2.sol";
import "../src/MasterChef.sol"; // adjust path

contract DeployVada is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);

        // 1. Deploy VadaToken
        VadaToken vada = new VadaToken();
        console2.log("VadaToken deployed at:", address(vada));

        // 2. Set emission rate and start block
        uint256 vadaPerBlock = 1e18; // 1 VADA per block
        uint256 startBlock = block.number + 10; // start mining after 10 blocks

        // 3. Deploy MasterChef with VadaToken
        MasterChef chef = new MasterChef(
            vada,
            vadaPerBlock,
            startBlock
        );
        console2.log("MasterChef deployed at:", address(chef));

        // 4. Transfer ownership of VadaToken to MasterChef
        vada.transferOwnership(address(chef));
        console2.log("Ownership of VadaToken transferred to MasterChef");

        vm.stopBroadcast();
    }
}
