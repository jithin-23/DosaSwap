// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "forge-std/Script.sol";
import "forge-std/console.sol";

import "../src/Router.sol";
import "../src/Factory.sol";
import "../src/Pair.sol";
import "../src/mocks/TokenA.sol";
import "../src/mocks/TokenB.sol";

contract LiquidityStatusScript is Script {
    // Deployed addresses
    address constant ROUTER_ADDR  = 0x6F9dd788AD5D21b6cCA527A8E0068F9b50b3F4e7;
    address constant FACTORY_ADDR = 0x70630a260b07c2b166766317cDfAC056B39f0380;

    address constant WMATIC_ADDR  = 0x638B6c9f461d4474A20c1231AcD016B09fCD7235;

    address constant TOKENA_ADDR  = 0x60018E6c83Cb668612616694c1EE0E21ee2F3B2d;
    address constant TOKENB_ADDR  = 0x536eba7B196AbC14f75B6d1EA7B7a2d55eB6b41b;

    function run() external view {
        Router router   = Router(payable(ROUTER_ADDR));
        Factory factory = Factory(FACTORY_ADDR);

        // Tokens to check liquidity for
        address tokenA = TOKENA_ADDR;
        address tokenB = TOKENB_ADDR;

        // Check pair existence
        address pairAddr = factory.getPair(tokenA, tokenB);

        if (pairAddr == address(0)) {
            console.log("Pair does not exist yet!");
            return;
        }

        console.log("Pair exists at:", pairAddr);

        Pair pair = Pair(pairAddr);

        // Get reserves
        (uint112 reserve0, uint112 reserve1) = pair.getReserves();
        address pairToken0 = pair.token0();
        address pairToken1 = pair.token1();

        console.log("Token0:", pairToken0, "reserve:", uint(reserve0));
        console.log("Token1:", pairToken1, "reserve:", uint(reserve1));

        // Deployer LP balance
        uint256 deployerLP = pair.balanceOf(msg.sender);
        console.log("Deployer LP balance:", deployerLP);

        // Total LP supply
        console.log("Total LP supply:", pair.totalSupply());
    }
}
