// src/contracts/addresses.ts
export const RPC_URL = import.meta.env.VITE_RPC_URL 

export const ROUTER_ADDRESS = (import.meta.env.VITE_ROUTER_ADDRESS || "").toLowerCase();
export const FACTORY_ADDRESS = (import.meta.env.VITE_FACTORY_ADDRESS || "").toLowerCase();
export const TOKEN_A = (import.meta.env.VITE_TOKENA_ADDRESS || "").toLowerCase();
export const TOKEN_B = (import.meta.env.VITE_TOKENB_ADDRESS || "").toLowerCase();
export const WMATIC = (import.meta.env.VITE_WMATIC_ADDRESS || "").toLowerCase();

export const MASTERCHEF_ADDRESS = (import.meta.env.VITE_MASTER_CHEF_ADDRESS || "").toLowerCase();
export const VADA_ADDRESS = (import.meta.env.VITE_VADA_ADDRESS || "").toLowerCase();