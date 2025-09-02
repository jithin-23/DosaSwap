// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

/*
 * MasterChefVada + VadaToken
 *
 * - VadaToken: ERC20 mintable by owner (MasterChef will be set as owner to mint rewards).
 * - MasterChefVada:
 *    * Distributes VADA tokens to stakers of LP tokens (Pair contracts).
 *    * Uses allocation points per pool (classic MasterChef pattern).
 *    * Tracks accVadaPerShare in 1e12 precision.
 *    * Requires users to approve MasterChef to move LP tokens.
 *
 * Notes:
 *  - Users must `approve(masterChefAddress, amount)` on the LP token before `deposit`.
 *  - MasterChef pulls LP tokens from users on deposit (transferFrom) and transfers LP tokens
 *    back to users on withdraw.
 *
 * Security notes:
 *  - OnlyOwner functions exist (add/set/update emission).
 *  - Minting of VADA typically done via MasterChef (MasterChef should be owner of VadaToken).
 */

import "lib/openzeppelin-contracts/contracts/token/ERC20/ERC20.sol";
import "lib/openzeppelin-contracts/contracts/token/ERC20/utils/SafeERC20.sol";
import "lib/openzeppelin-contracts/contracts/access/Ownable.sol";
import "lib/openzeppelin-contracts/contracts/utils/Address.sol";

/// @notice VADA token (mintable by owner)
contract VadaToken is ERC20, Ownable {
    constructor() ERC20("Vada Token", "VADA") Ownable(msg.sender) {}

    /// @notice mint new VADA to an address (only owner)
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}

/// @notice MasterChef-like contract for distributing VADA rewards to stakers
contract MasterChef is Ownable {
    using SafeERC20 for ERC20;
    using Address for address;

    /// Info of each user that stakes LP tokens.
    struct UserInfo {
        uint256 amount;     // How many LP tokens the user has provided.
        uint256 rewardDebt; // Reward debt (see explanation below).
    }

    /// Info of each pool.
    struct PoolInfo {
        ERC20 lpToken;           // Address of LP token contract.
        uint256 allocPoint;      // How many allocation points assigned to this pool. VADA to distribute per block.
        uint256 lastRewardBlock; // Last block number that VADA distribution occurred.
        uint256 accVadaPerShare; // Accumulated VADA per share, times 1e12. See below.
    }

    /// The VADA TOKEN!
    VadaToken public vada;

    /// VADA tokens created per block.
    uint256 public vadaPerBlock;

    /// Array of pool info
    PoolInfo[] public poolInfo;

    /// Info of each user that stakes LP tokens (poolId => user => info)
    mapping(uint256 => mapping(address => UserInfo)) public userInfo;

    /// Total allocation points. Must be the sum of all allocation points in all pools.
    uint256 public totalAllocPoint = 0;

    /// The block number when VADA mining starts.
    uint256 public startBlock;

    /// Precision for accVadaPerShare
    uint256 private constant ACC_VADA_PRECISION = 1e12;

    /// Events
    event AddPool(uint256 indexed pid, address indexed lpToken, uint256 allocPoint);
    event SetPool(uint256 indexed pid, uint256 allocPoint);
    event Deposit(address indexed user, uint256 indexed pid, uint256 amount);
    event Withdraw(address indexed user, uint256 indexed pid, uint256 amount);
    event EmergencyWithdraw(address indexed user, uint256 indexed pid, uint256 amount);
    event UpdateEmission(uint256 oldPerBlock, uint256 newPerBlock);

    constructor(
        VadaToken _vada,
        uint256 _vadaPerBlock,
        uint256 _startBlock
    ) Ownable(msg.sender) {
        vada = _vada;
        vadaPerBlock = _vadaPerBlock;
        startBlock = _startBlock;
    }

    // -----------------------
    // Pool management (owner)
    // -----------------------

    /// @notice Add a new lp to the pool. Can only be called by the owner.
    /// DO NOT add the same LP token twice.
    function add(uint256 _allocPoint, ERC20 _lpToken, bool _withUpdate) external onlyOwner {
        if (_withUpdate) {
            massUpdatePools();
        }
        uint256 lastRewardBlock = block.number > startBlock ? block.number : startBlock;
        totalAllocPoint += _allocPoint;
        poolInfo.push(
            PoolInfo({
                lpToken: _lpToken,
                allocPoint: _allocPoint,
                lastRewardBlock: lastRewardBlock,
                accVadaPerShare: 0
            })
        );
        emit AddPool(poolInfo.length - 1, address(_lpToken), _allocPoint);
    }

    /// @notice Update the given pool's VADA allocation point. Can only be called by the owner.
    function set(uint256 _pid, uint256 _allocPoint, bool _withUpdate) external onlyOwner {
        if (_withUpdate) {
            massUpdatePools();
        }
        totalAllocPoint = totalAllocPoint - poolInfo[_pid].allocPoint + _allocPoint;
        poolInfo[_pid].allocPoint = _allocPoint;
        emit SetPool(_pid, _allocPoint);
    }

    /// @notice Update emission rate. Only owner
    function updateEmissionRate(uint256 _vadaPerBlock) external onlyOwner {
        emit UpdateEmission(vadaPerBlock, _vadaPerBlock);
        vadaPerBlock = _vadaPerBlock;
    }

    // -----------------------
    // View helpers
    // -----------------------

    /// @notice Returns number of pools
    function poolLength() external view returns (uint256) {
        return poolInfo.length;
    }

    /// @notice View function to see pending VADA on frontend.
    function pendingVada(uint256 _pid, address _user) external view returns (uint256) {
        PoolInfo storage pool = poolInfo[_pid];
        UserInfo storage user = userInfo[_pid][_user];
        uint256 accVadaPerShare = pool.accVadaPerShare;
        uint256 lpSupply = pool.lpToken.balanceOf(address(this));

        if (block.number > pool.lastRewardBlock && lpSupply != 0 && totalAllocPoint != 0) {
            uint256 blocks = block.number - pool.lastRewardBlock;
            uint256 vadaReward = (blocks * vadaPerBlock * pool.allocPoint) / totalAllocPoint;
            accVadaPerShare += (vadaReward * ACC_VADA_PRECISION) / lpSupply;
        }
        return (user.amount * accVadaPerShare) / ACC_VADA_PRECISION - user.rewardDebt;
    }

    // -----------------------
    // Update pools
    // -----------------------

    /// @notice Update reward variables for all pools.
    function massUpdatePools() public {
        uint256 length = poolInfo.length;
        for (uint256 pid = 0; pid < length; ++pid) {
            updatePool(pid);
        }
    }

    /// @notice Update reward variables of the given pool to be up-to-date.
    function updatePool(uint256 _pid) public {
        PoolInfo storage pool = poolInfo[_pid];
        if (block.number <= pool.lastRewardBlock) {
            return;
        }
        uint256 lpSupply = pool.lpToken.balanceOf(address(this));
        if (lpSupply == 0 || pool.allocPoint == 0) {
            pool.lastRewardBlock = block.number;
            return;
        }
        uint256 blocks = block.number - pool.lastRewardBlock;
        uint256 vadaReward = (blocks * vadaPerBlock * pool.allocPoint) / totalAllocPoint;

        // Mint VADA to MasterChef contract to distribute (owner must be MasterChef or owner must have minting rights)
        // In practice: MasterChef should be the owner of VadaToken, or VadaToken.mint called by owner externally.
        vada.mint(address(this), vadaReward);

        pool.accVadaPerShare += (vadaReward * ACC_VADA_PRECISION) / lpSupply;
        pool.lastRewardBlock = block.number;
    }

    // -----------------------
    // Deposit / withdraw
    // -----------------------

    /// @notice Deposit LP tokens to MasterChef for VADA allocation.
    function deposit(uint256 _pid, uint256 _amount) external {
        PoolInfo storage pool = poolInfo[_pid];
        UserInfo storage user = userInfo[_pid][msg.sender];

        updatePool(_pid);

        // If user already has some amount, send pending
        if (user.amount > 0) {
            uint256 pending = (user.amount * pool.accVadaPerShare) / ACC_VADA_PRECISION - user.rewardDebt;
            if (pending > 0) {
                safeVadaTransfer(msg.sender, pending);
            }
        }

        if (_amount > 0) {
            // Pull LP tokens from user
            pool.lpToken.safeTransferFrom(msg.sender, address(this), _amount);
            user.amount += _amount;
        }

        // Update rewardDebt
        user.rewardDebt = (user.amount * pool.accVadaPerShare) / ACC_VADA_PRECISION;
        emit Deposit(msg.sender, _pid, _amount);
    }

    /// @notice Withdraw LP tokens from MasterChef.
    function withdraw(uint256 _pid, uint256 _amount) external {
        PoolInfo storage pool = poolInfo[_pid];
        UserInfo storage user = userInfo[_pid][msg.sender];
        require(user.amount >= _amount, "withdraw: not good");

        updatePool(_pid);

        uint256 pending = (user.amount * pool.accVadaPerShare) / ACC_VADA_PRECISION - user.rewardDebt;
        if (pending > 0) {
            safeVadaTransfer(msg.sender, pending);
        }

        if (_amount > 0) {
            user.amount -= _amount;
            pool.lpToken.safeTransfer(msg.sender, _amount);
        }
        user.rewardDebt = (user.amount * pool.accVadaPerShare) / ACC_VADA_PRECISION;
        emit Withdraw(msg.sender, _pid, _amount);
    }

    /// @notice Withdraw without caring about rewards. EMERGENCY ONLY.
    function emergencyWithdraw(uint256 _pid) external {
        PoolInfo storage pool = poolInfo[_pid];
        UserInfo storage user = userInfo[_pid][msg.sender];

        uint256 amount = user.amount;
        user.amount = 0;
        user.rewardDebt = 0;

        // Send LP tokens back
        pool.lpToken.safeTransfer(msg.sender, amount);
        emit EmergencyWithdraw(msg.sender, _pid, amount);
    }

    // -----------------------
    // Internal helpers
    // -----------------------

    /// @notice Safe VADA transfer function, just in case rounding error causes pool to not have enough VADA.
    function safeVadaTransfer(address _to, uint256 _amount) internal {
        uint256 vadaBal = vada.balanceOf(address(this));
        if (_amount > vadaBal) {
            vada.transfer(_to, vadaBal);
        } else {
            vada.transfer(_to, _amount);
        }
    }

    // -----------------------
    // Admin / utility
    // -----------------------

    /// @notice Recover ERC20 sent to contract by mistake (only owner).
    function recoverERC20(address tokenAddress, uint256 tokenAmount) external onlyOwner {
        require(tokenAddress != address(vada), "cannot recover vada");
        ERC20(tokenAddress).safeTransfer(msg.sender, tokenAmount);
    }
}
