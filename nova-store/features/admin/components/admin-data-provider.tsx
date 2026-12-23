"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { ApiSchemas } from "@/lib/api/types";
const AdminDashboardContext = createContext<ApiSchemas["DashboardStats"] | null>(null);
export function AdminDataProvider({ dashboard, children }: { dashboard: ApiSchemas["DashboardStats"]; children: ReactNode }) { return <AdminDashboardContext.Provider value={dashboard}>{children}</AdminDashboardContext.Provider>; }
export function useInitialAdminDashboard() { const value=useContext(AdminDashboardContext); if(!value) throw new Error("Admin dashboard data is missing."); return value; }
