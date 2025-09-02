// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "forge-std/Script.sol";
import "forge-std/console.sol";

import "../src/Factory.sol";
import "../src/Pair.sol";
import "../src/mocks/TokenA.sol";
import "../src/mocks/TokenB.sol";

contract LiquidityPositionScript is Script {
    // Deployed addresses
    address constant FACTORY_ADDR = 0x70630a260b07c2b166766317cDfAC056B39f0380;
    address constant TOKENA_ADDR = 0x60018E6c83Cb668612616694c1EE0E21ee2F3B2d;
    address constant TOKENB_ADDR = 0x536eba7B196AbC14f75B6d1EA7B7a2d55eB6b41b;

    function run() external view {
        // User to inspect
        address user = 0xEe715D43bb8813b45624bc8d871D85F056d2E4C4;

        console.log("Inspecting user:", user);
        console.log("Factory:", FACTORY_ADDR);
        console.log("TokenA:", TOKENA_ADDR);
        console.log("TokenB:", TOKENB_ADDR);

        Factory factory = Factory(FACTORY_ADDR);

        // find pair
        address pairAddr = factory.getPair(TOKENA_ADDR, TOKENB_ADDR);
        if (pairAddr == address(0)) {
            console.log("Pair does not exist for the provided token pair.");
            return;
        }

        console.log("Pair address:", pairAddr);

        Pair pair = Pair(pairAddr);

        // get token ordering and reserves
        (uint112 r0, uint112 r1) = pair.getReserves();
        address p0 = pair.token0();
        address p1 = pair.token1();

        console.log("Pair token0:", p0);
        console.log("Pair token1:", p1);
        console.log("Reserves token0:", uint256(r0));
        console.log("Reserves token1:", uint256(r1));

        // LP balances
        uint256 userLP = pair.balanceOf(user);
        uint256 totalLP = pair.totalSupply();

        console.log("User LP balance:", userLP);
        console.log("Total LP supply:", totalLP);

        if (totalLP == 0) return;

        // compute user's share
        uint256 shareWad = (userLP * 1e18) / totalLP;

        uint256 userToken0 = (uint256(r0) * shareWad) / 1e18;
        uint256 userToken1 = (uint256(r1) * shareWad) / 1e18;

        if (p0 == TOKENA_ADDR) {
            console.log("User's share of TOKENA:", userToken0);
            console.log("User's share of TOKENB:", userToken1);
        } else {
            console.log("User's share of TOKENA:", userToken1);
            console.log("User's share of TOKENB:", userToken0);
        }

        // Get token symbols via TokenA/TokenB contracts
        try TokenA(TOKENA_ADDR).symbol() returns (string memory sA) {
            console.log("TOKENA symbol:", sA);
        } catch {}

        try TokenB(TOKENB_ADDR).symbol() returns (string memory sB) {
            console.log("TOKENB symbol:", sB);
        } catch {}

        uint256 pctTimes1e6 = (shareWad * 100 * 1e6) / 1e18;
        console.log(
            "User pool share (approx):",
            pctTimes1e6 / 1e6,
            ".",
            pctTimes1e6 % 1e6
            // "% (integer.frac*1e6)"
        );
    }
}
