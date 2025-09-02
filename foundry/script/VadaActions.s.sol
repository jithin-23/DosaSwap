// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "forge-std/Script.sol";
import "../src/MasterChef.sol";

contract AdminActions is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address admin = vm.addr(pk);

        vm.startBroadcast(pk);

        // ==============================
        // Replace with your deployments
        // ==============================
        MasterChef chef = MasterChef(0xA26001B5901fA8f9a356b84eD06f9615a51d1dc1);
        IERC20 lpToken = IERC20(0x5a3B61Ed9eDc12523f5d6e23B934B2CC399cc948);

        // ------------------------------
        // 1. Add a new pool (allocPoint=100, update=true)
        // ------------------------------
        chef.add(100, ERC20(address(lpToken)), true);
        console.log(" Pool added with LP:", address(lpToken));

        // ------------------------------
        // 2. Approve LP transfer
        // ------------------------------
        uint256 depositAmount = 10 ether; // adjust based on LP decimals
        lpToken.approve(address(chef), depositAmount);
        console.log(" Approved LP:", depositAmount);

        // ------------------------------
        // 3. Deposit LP into pool (pid=0)
        // ------------------------------
        chef.deposit(0, depositAmount);
        console.log(" Deposited", depositAmount, "LP into pool 0");

        // ------------------------------
        // 4. Query pending rewards
        // ------------------------------
        uint256 pending = chef.pendingVada(0, admin);
        console.log(" Pending rewards for admin:", pending);

        vm.stopBroadcast();
    }
}
