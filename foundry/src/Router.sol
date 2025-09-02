// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "lib/openzeppelin-contracts/contracts/token/ERC20/IERC20.sol";

/// @notice Minimal Pair interface matching your Pair.sol
interface IPair {
    function token0() external view returns (address);
    function token1() external view returns (address);
    function getReserves() external view returns (uint112 reserve0, uint112 reserve1);

    function mint(address to) external returns (uint liquidity);
    function burn(address to) external returns (uint amount0, uint amount1);
    function swap(uint amount0Out, uint amount1Out, address to) external;
}

/// @notice Minimal Factory interface
interface IFactory {
    function getPair(address, address) external view returns (address);
    function createPair(address, address) external returns (address);
}

/// @notice Wrapped MATIC (WETH-style) interface
interface IWMATIC {
    function deposit() external payable;
    function withdraw(uint) external;
    function transfer(address, uint) external returns (bool);
}

/// @notice UniswapV2-style router (no permit; MATIC via WMATIC)
contract Router {
    address public immutable factory;
    address public immutable WMATIC;

    error InsufficientA();
    error InsufficientB();
    error InsufficientOutputAmount();
    error ExcessiveInputAmount();
    error InvalidPath();
    error TransferFailed();

    constructor(address _factory, address _WMATIC) {
        factory = _factory;
        WMATIC = _WMATIC;
    }

    // ---------------------------
    // Liquidity (Token-Token)
    // ---------------------------

    function addLiquidity(
        address tokenA,
        address tokenB,
        uint amountADesired,
        uint amountBDesired,
        uint amountAMin,
        uint amountBMin,
        address to
    ) external returns (uint amountA, uint amountB, uint liquidity) {
        // ensure pair exists
        if (IFactory(factory).getPair(tokenA, tokenB) == address(0)) {
            IFactory(factory).createPair(tokenA, tokenB);
        }

        address pair = pairFor(factory, tokenA, tokenB);
        (uint112 reserveA, uint112 reserveB) = getReserves(factory, tokenA, tokenB);

        if (reserveA == 0 && reserveB == 0) {
            (amountA, amountB) = (amountADesired, amountBDesired);
        } else {
            uint amountBOptimal = quote(amountADesired, reserveA, reserveB);
            if (amountBOptimal <= amountBDesired) {
                if (amountBOptimal < amountBMin) revert InsufficientB();
                (amountA, amountB) = (amountADesired, amountBOptimal);
            } else {
                uint amountAOptimal = quote(amountBDesired, reserveB, reserveA);
                if (amountAOptimal < amountAMin) revert InsufficientA();
                (amountA, amountB) = (amountAOptimal, amountBDesired);
            }
        }

        _safeTransferFrom(tokenA, msg.sender, pair, amountA);
        _safeTransferFrom(tokenB, msg.sender, pair, amountB);
        liquidity = IPair(pair).mint(to);
    }

    function removeLiquidity(
        address tokenA,
        address tokenB,
        uint liquidity,
        uint amountAMin,
        uint amountBMin,
        address to
    ) external returns (uint amountA, uint amountB) {
        address pair = pairFor(factory, tokenA, tokenB);
        _safeTransferFrom(pair, msg.sender, pair, liquidity);

        (uint amount0, uint amount1) = IPair(pair).burn(to);
        (address token0,) = sortTokens(tokenA, tokenB);

        (amountA, amountB) = tokenA == token0 ? (amount0, amount1) : (amount1, amount0);
        if (amountA < amountAMin) revert InsufficientA();
        if (amountB < amountBMin) revert InsufficientB();
    }

    // ---------------------------
    // Liquidity (Token-MATIC via WMATIC)
    // ---------------------------

    function addLiquidityMATIC(
        address token,
        uint amountTokenDesired,
        uint amountTokenMin,
        uint amountMATICMin,
        address to
    ) external payable returns (uint amountToken, uint amountMATIC, uint liquidity) {
        if (IFactory(factory).getPair(token, WMATIC) == address(0)) {
            IFactory(factory).createPair(token, WMATIC);
        }

        address pair = pairFor(factory, token, WMATIC);
        (uint112 reserveToken, uint112 reserveWMATIC) = getReserves(factory, token, WMATIC);

        if (reserveToken == 0 && reserveWMATIC == 0) {
            amountToken = amountTokenDesired;
            amountMATIC = msg.value;
        } else {
            uint amountMATICOptimal = quote(amountTokenDesired, reserveToken, reserveWMATIC);
            if (amountMATICOptimal <= msg.value) {
                if (amountMATICOptimal < amountMATICMin) revert InsufficientB();
                (amountToken, amountMATIC) = (amountTokenDesired, amountMATICOptimal);
            } else {
                uint amountTokenOptimal = quote(msg.value, reserveWMATIC, reserveToken);
                if (amountTokenOptimal < amountTokenMin) revert InsufficientA();
                (amountToken, amountMATIC) = (amountTokenOptimal, msg.value);
            }
        }

        _safeTransferFrom(token, msg.sender, pair, amountToken);

        // wrap MATIC -> WMATIC and send to pair
        IWMATIC(WMATIC).deposit{value: amountMATIC}();
        if (!IWMATIC(WMATIC).transfer(pair, amountMATIC)) revert TransferFailed();

        liquidity = IPair(pair).mint(to);

        // refund dust MATIC if any
        if (msg.value > amountMATIC) {
            (bool ok,) = msg.sender.call{value: (msg.value - amountMATIC)}("");
            require(ok, "MATIC_REFUND_FAILED");
        }
    }

    function removeLiquidityMATIC(
        address token,
        uint liquidity,
        uint amountTokenMin,
        uint amountMATICMin,
        address to
    ) external returns (uint amountToken, uint amountMATIC) {
        address pair = pairFor(factory, token, WMATIC);
        _safeTransferFrom(pair, msg.sender, pair, liquidity);

        (uint amount0, uint amount1) = IPair(pair).burn(address(this));
        (address token0,) = sortTokens(token, WMATIC);
        (uint amountTokenOut, uint amountWMATICOut) =
            token == token0 ? (amount0, amount1) : (amount1, amount0);

        if (amountTokenOut < amountTokenMin) revert InsufficientA();
        if (amountWMATICOut < amountMATICMin) revert InsufficientB();

        _safeTransfer(token, to, amountTokenOut);
        IWMATIC(WMATIC).withdraw(amountWMATICOut);

        (bool ok,) = to.call{value: amountWMATICOut}("");
        require(ok, "MATIC_TRANSFER_FAILED");

        amountToken = amountTokenOut;
        amountMATIC = amountWMATICOut;
    }

    // ---------------------------
    // Swaps (token-token)
    // ---------------------------

    function swapExactTokensForTokens(
        uint amountIn,
        uint amountOutMin,
        address[] calldata path,
        address to
    ) external returns (uint[] memory amounts) {
        if (path.length < 2) revert InvalidPath();
        amounts = getAmountsOut(factory, amountIn, path);
        if (amounts[amounts.length - 1] < amountOutMin) revert InsufficientOutputAmount();

        _safeTransferFrom(path[0], msg.sender, pairFor(factory, path[0], path[1]), amounts[0]);
        _swap(amounts, path, to);
    }

    function swapTokensForExactTokens(
        uint amountOut,
        uint amountInMax,
        address[] calldata path,
        address to
    ) external returns (uint[] memory amounts) {
        if (path.length < 2) revert InvalidPath();
        amounts = getAmountsIn(factory, amountOut, path);
        if (amounts[0] > amountInMax) revert ExcessiveInputAmount();

        _safeTransferFrom(path[0], msg.sender, pairFor(factory, path[0], path[1]), amounts[0]);
        _swap(amounts, path, to);
    }

    // ---------------------------
    // Swaps (MATIC via WMATIC)
    // ---------------------------

    function swapExactMATICForTokens(
        uint amountOutMin,
        address[] calldata path,
        address to
    ) external payable returns (uint[] memory amounts) {
        require(path.length >= 2 && path[0] == WMATIC, "PATH_MUST_START_WMATIC");
        amounts = getAmountsOut(factory, msg.value, path);
        if (amounts[amounts.length - 1] < amountOutMin) revert InsufficientOutputAmount();

        IWMATIC(WMATIC).deposit{value: msg.value}();
        if (!IWMATIC(WMATIC).transfer(pairFor(factory, path[0], path[1]), amounts[0])) {
            revert TransferFailed();
        }
        _swap(amounts, path, to);
    }

    function swapExactTokensForMATIC(
        uint amountIn,
        uint amountOutMin,
        address[] calldata path,
        address to
    ) external returns (uint[] memory amounts) {
        require(path.length >= 2 && path[path.length - 1] == WMATIC, "PATH_MUST_END_WMATIC");
        amounts = getAmountsOut(factory, amountIn, path);
        if (amounts[amounts.length - 1] < amountOutMin) revert InsufficientOutputAmount();

        _safeTransferFrom(path[0], msg.sender, pairFor(factory, path[0], path[1]), amounts[0]);
        _swap(amounts, path, address(this));

        uint amountOut = amounts[amounts.length - 1];
        IWMATIC(WMATIC).withdraw(amountOut);

        (bool ok,) = to.call{value: amountOut}("");
        require(ok, "MATIC_TRANSFER_FAILED");
    }

    // ---------------------------
    // Internal swap executor
    // ---------------------------

    function _swap(uint[] memory amounts, address[] memory path, address _to) internal {
        for (uint i = 0; i < path.length - 1; i++) {
            (address input, address output) = (path[i], path[i+1]);
            address pair = pairFor(factory, input, output);
            (address token0,) = sortTokens(input, output);

            uint amountOut = amounts[i+1];
            (uint amount0Out, uint amount1Out) =
                input == token0 ? (uint(0), amountOut) : (amountOut, uint(0));

            address nextTo = i < path.length - 2
                ? pairFor(factory, output, path[i+2])
                : _to;

            IPair(pair).swap(amount0Out, amount1Out, nextTo);
        }
    }

    // ---------------------------
    // Math helpers (UniswapV2 style)
    // ---------------------------

    function quote(uint amountA, uint reserveA, uint reserveB) public pure returns (uint amountB) {
        require(amountA > 0, "INSUFFICIENT_AMOUNT");
        require(reserveA > 0 && reserveB > 0, "INSUFFICIENT_LIQUIDITY");
        amountB = (amountA * reserveB) / reserveA;
    }

    // NOTE: must match your Pair fee (0.25% => 9975/10000)
    function getAmountOut(uint amountIn, uint reserveIn, uint reserveOut)
        public
        pure
        returns (uint amountOut)
    {
        require(amountIn > 0, "INSUFFICIENT_INPUT");
        require(reserveIn > 0 && reserveOut > 0, "INSUFFICIENT_LIQUIDITY");

        uint amountInWithFee = amountIn * 9975 / 10000; // 0.25% fee
        uint numerator = amountInWithFee * reserveOut;
        uint denominator = reserveIn + amountInWithFee;
        amountOut = numerator / denominator;
    }

    function getAmountIn(uint amountOut, uint reserveIn, uint reserveOut)
        public
        pure
        returns (uint amountIn)
    {
        require(amountOut > 0, "INSUFFICIENT_OUTPUT");
        require(reserveIn > 0 && reserveOut > 0, "INSUFFICIENT_LIQUIDITY");

        uint numerator = reserveIn * amountOut * 10000;
        uint denominator = (reserveOut - amountOut) * 9975;
        amountIn = numerator / denominator + 1;
    }

    function getAmountsOut(address _factory, uint amountIn, address[] memory path)
        public
        view
        returns (uint[] memory amounts)
    {
        if (path.length < 2) revert InvalidPath();

        amounts = new uint[](path.length);
        amounts[0] = amountIn;

        for (uint i = 0; i < path.length - 1; i++) {
            (uint112 reserveIn, uint112 reserveOut) = getReserves(_factory, path[i], path[i+1]);
            amounts[i+1] = getAmountOut(amounts[i], reserveIn, reserveOut);
        }
    }

    function getAmountsIn(address _factory, uint amountOut, address[] memory path)
        public
        view
        returns (uint[] memory amounts)
    {
        if (path.length < 2) revert InvalidPath();

        amounts = new uint[](path.length);
        amounts[amounts.length - 1] = amountOut;

        for (uint i = path.length - 1; i > 0; i--) {
            (uint112 reserveIn, uint112 reserveOut) = getReserves(_factory, path[i-1], path[i]);
            amounts[i-1] = getAmountIn(amounts[i], reserveIn, reserveOut);
        }
    }

    // ---------------------------
    // Pair helpers
    // ---------------------------

    function pairFor(address _factory, address tokenA, address tokenB)
        public
        view
        returns (address pair)
    {
        pair = IFactory(_factory).getPair(tokenA, tokenB);
        if (pair == address(0)) {
            revert("PAIR_NOT_FOUND");
        }
    }

    function getReserves(address _factory, address tokenA, address tokenB)
        public
        view
        returns (uint112 reserveA, uint112 reserveB)
    {
        (address token0,) = sortTokens(tokenA, tokenB);
        address pair = IFactory(_factory).getPair(tokenA, tokenB);
        require(pair != address(0), "PAIR_NOT_FOUND");

        (uint112 reserve0, uint112 reserve1) = IPair(pair).getReserves();
        (reserveA, reserveB) = tokenA == token0 ? (reserve0, reserve1) : (reserve1, reserve0);
    }

    function sortTokens(address tokenA, address tokenB)
        public
        pure
        returns (address token0, address token1)
    {
        require(tokenA != tokenB, "IDENTICAL_ADDRESSES");
        (token0, token1) = tokenA < tokenB ? (tokenA, tokenB) : (tokenB, tokenA);
        require(token0 != address(0), "ZERO_ADDRESS");
    }

    // ---------------------------
    // Safe transfer helpers
    // ---------------------------

    function _safeTransferFrom(address token, address from, address to, uint value) internal {
        bool ok = IERC20(token).transferFrom(from, to, value);
        if (!ok) revert TransferFailed();
    }

    function _safeTransfer(address token, address to, uint value) internal {
        bool ok = IERC20(token).transfer(to, value);
        if (!ok) revert TransferFailed();
    }

    // Only accept MATIC from WMATIC contract (safety)
    receive() external payable {
        require(msg.sender == WMATIC, "RECEIVE_WMATIC_ONLY");
    }
}
