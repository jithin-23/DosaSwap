// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "forge-std/Script.sol";

interface IERC20 {
    function mint(address to, uint256 amount) external;
}

contract MintTokensScript is Script {
    function run() external {
        // Load deployer private key from env
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY_1");
        vm.startBroadcast(deployerPrivateKey);

        // Replace with your deployed token addresses
        address tokenA = 0x60018E6c83Cb668612616694c1EE0E21ee2F3B2d;
        address tokenB = 0x536eba7B196AbC14f75B6d1EA7B7a2d55eB6b41b;

        // Recipient addresses
        address account1 = 0xEe715D43bb8813b45624bc8d871D85F056d2E4C4;
        address account2 = 0xcf9D4AF9f5A054ddf211CA2fEa615d2e43a45AAC;

        // Amounts to mint (in wei, e.g., 1000 * 10**18)
        uint256 amountA = 1000 * 1e18;
        uint256 amountB = 500 * 1e18;

        // Mint tokenA
        IERC20(tokenA).mint(account1, amountA);
        IERC20(tokenA).mint(account2, amountA);

        // Mint tokenB
        IERC20(tokenB).mint(account1, amountB);
        IERC20(tokenB).mint(account2, amountB);

        vm.stopBroadcast();

        console.log("Minted TokenA and TokenB to accounts");
    }
}
