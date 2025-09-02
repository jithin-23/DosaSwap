// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "forge-std/Script.sol";
import "forge-std/console.sol";

import "../src/Router.sol";
import "../src/Pair.sol";
import "../src/mocks/TokenA.sol";
import "../src/mocks/TokenB.sol";

contract PlaygroundAmoy is Script {
    // Already deployed addresses on Amoy
    address constant ROUTER_ADDR = 0x6F9dd788AD5D21b6cCA527A8E0068F9b50b3F4e7;
    address constant FACTORY_ADDR = 0x70630a260b07c2b166766317cDfAC056B39f0380;
    address constant WMATIC = 0x638B6c9f461d4474A20c1231AcD016B09fCD7235;

    address constant TOKENA_ADDR = 0x60018E6c83Cb668612616694c1EE0E21ee2F3B2d;
    address constant TOKENB_ADDR = 0x536eba7B196AbC14f75B6d1EA7B7a2d55eB6b41b;

    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY_1");
        address deployer = vm.addr(pk);

        vm.startBroadcast(pk);

        // Connect to deployed contracts
        Router router = Router(payable(ROUTER_ADDR));
        TokenA tokenA = TokenA(TOKENA_ADDR);
        TokenB tokenB = TokenB(TOKENB_ADDR);

        console.log("Deployer          :", deployer);
        console.log("Router            :", ROUTER_ADDR);
        console.log("Factory           :", FACTORY_ADDR);
        console.log("WMATIC            :", WMATIC);
        console.log("TokenA            :", TOKENA_ADDR);
        console.log("TokenB            :", TOKENB_ADDR);

        // Mint some test tokens to deployer (if your mock tokens allow it)
        // tokenA.mint(deployer, 10_000 ether);
        // tokenB.mint(deployer, 10_000 ether);

        console.log("Deployer TKA bal  :", tokenA.balanceOf(deployer));
        console.log("Deployer TKB bal  :", tokenB.balanceOf(deployer));

        // Approve router to spend tokens
        tokenA.approve(ROUTER_ADDR, type(uint256).max);
        tokenB.approve(ROUTER_ADDR, type(uint256).max);

        // Add liquidity TokenA-TokenB
        uint amountADesired = 1000 ether;
        uint amountBDesired = 2000 ether;
        uint amountAMin = 990 ether;
        uint amountBMin = 1980 ether;

        // (uint amountA, uint amountB, uint liquidity) = router.addLiquidity(
        //     TOKENA_ADDR,
        //     TOKENB_ADDR,
        //     amountADesired,
        //     amountBDesired,
        //     amountAMin,
        //     amountBMin,
        //     deployer
        // );

        // console.log("Added liquidity A,B :", amountA, amountB);
        // console.log("LP minted           :", liquidity);

        // // Get pair address from factory
        // address pairAddr = router.factory(); // or call factory.getPair(TOKENA_ADDR, TOKENB_ADDR)
        // console.log("Pair address:", pairAddr);

        // // Swap example: TokenA -> TokenB
        // address[] memory path = new address[](2);
        // path[0] = TOKENA_ADDR;
        // path[1] = TOKENB_ADDR;

        // uint amountIn = 10 ether;
        // uint amountOutMin = 0;

        // uint preA = tokenA.balanceOf(deployer);
        // uint preB = tokenB.balanceOf(deployer);

        // router.swapExactTokensForTokens(amountIn, amountOutMin, path, deployer);

        // console.log("Swap spent TKA :", preA - tokenA.balanceOf(deployer));
        // console.log("Swap got   TKB :", tokenB.balanceOf(deployer) - preB);

        vm.stopBroadcast();
    }
}
