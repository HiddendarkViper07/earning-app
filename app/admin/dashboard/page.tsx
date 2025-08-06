"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { supabase } from "@/lib/supabase"
import { formatCurrency } from "@/lib/utils"
import { toast } from "sonner"
import {
  Users,
  Wallet,
  TrendingUp,
  CheckCircle,
  XCircle,
  Clock,
  Crown,
  Shield,
  LogOut,
  Settings,
  Activity,
  AlertTriangle,
  DollarSign,
  Plus,
  Trash2,
  Eye,
  Bell,
  BarChart3,
  UserCheck,
  UserX,
  Gift,
  Calendar,
  Phone,
  EyeOff,
} from "lucide-react"

interface AdminStats {
  totalUsers: number
  activeUsers: number
  totalEarnings: number
  pendingWithdrawals: number
  totalMembers: number
  todaySignups: number
  totalWithdrawn: number
  pendingMemberships: number
  totalTasks: number
  activeTasks: number
  todayLogins: number
  totalTransactions: number
}

interface User {
  id: string
  email: string
  full_name: string
  phone: string
  wallet_balance: number
  total_earned: number
  is_member: boolean
  is_admin: boolean
  status: string
  signin_streak: number
  login_count: number
  last_login: string
  created_at: string
}

interface Task {
  id: string
  title: string
  description: string
  task_type: string
  reward_amount: number
  external_url: string
  image_url: string
  category: string
  difficulty_level: string
  estimated_time: number
  priority: number
  is_active: boolean
  created_at: string
}

interface WithdrawalRequest {
  id: string
  user_id: string
  amount: number
  upi_id: string
  status: string
  created_at: string
  users: {
    full_name: string
    email: string
    phone: string
  }
}

interface MembershipRequest {
  id: string
  user_id: string
  amount: number
  payment_method: string
  utr_number: string
  payment_screenshot_url: string
  status: string
  created_at: string
  users: {
    full_name: string
    email: string
    phone: string
  }
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    activeUsers: 0,
    totalEarnings: 0,
    pendingWithdrawals: 0,
    totalMembers: 0,
    todaySignups: 0,
    totalWithdrawn: 0,
    pendingMemberships: 0,
    totalTasks: 0,
    activeTasks: 0,
    todayLogins: 0,
    totalTransactions: 0,
  })

  const [users, setUsers] = useState<User[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>([])
  const [membershipRequests, setMembershipRequests] = useState<MembershipRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [currentAdmin, setCurrentAdmin] = useState<any>(null)
  const [activeTab, setActiveTab] = useState("overview")

  // Task form states
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    task_type: "survey",
    reward_amount: 0,
    external_url: "",
    category: "general",
    difficulty_level: "easy",
    estimated_time: 5,
    priority: 1,
  })
  const [editingTask, setEditingTask] = useState<string | null>(null)

  const router = useRouter()

  useEffect(() => {
    checkAdminAccess()
  }, [])

  const checkAdminAccess = async () => {
    try {
      // Check for admin session
      const adminSession = localStorage.getItem("admin_session")
      if (adminSession) {
        const adminData = JSON.parse(adminSession)
        setCurrentAdmin(adminData)
        await fetchAllData()
        return
      }

      // Check regular Supabase auth
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        router.push("/auth/login")
        return
      }

      // Check if user is admin
      const { data: userData } = await supabase.from("users").select("*").eq("id", session.user.id).single()

      if (!userData?.is_admin) {
        toast.error("Access denied. Admin privileges required.")
        router.push("/dashboard")
        return
      }

      setCurrentAdmin(userData)
      await fetchAllData()
    } catch (error) {
      toast.error("Failed to verify admin access")
      router.push("/auth/login")
    }
  }

  const fetchAllData = async () => {
    try {
      await Promise.all([fetchStats(), fetchUsers(), fetchTasks(), fetchWithdrawals(), fetchMemberships()])
    } catch (error) {
      toast.error("Failed to load admin data")
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      // Get all stats in parallel
      const [
        { count: totalUsers },
        { count: activeUsers },
        { count: totalMembers },
        { count: todaySignups },
        { count: pendingWithdrawals },
        { count: pendingMemberships },
        { count: totalTasks },
        { count: activeTasks },
        { count: todayLogins },
        { count: totalTransactions },
        { data: earningsData },
        { data: withdrawnData },
      ] = await Promise.all([
        supabase.from("users").select("*", { count: "exact", head: true }),
        supabase.from("users").select("*", { count: "exact", head: true }).eq("status", "active"),
        supabase.from("users").select("*", { count: "exact", head: true }).eq("is_member", true),
        supabase
          .from("users")
          .select("*", { count: "exact", head: true })
          .gte("created_at", new Date().toISOString().split("T")[0]),
        supabase.from("withdrawal_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("membership_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("tasks").select("*", { count: "exact", head: true }),
        supabase.from("tasks").select("*", { count: "exact", head: true }).eq("is_active", true),
        supabase
          .from("users")
          .select("*", { count: "exact", head: true })
          .gte("last_login", new Date().toISOString().split("T")[0]),
        supabase.from("transactions").select("*", { count: "exact", head: true }),
        supabase.from("users").select("total_earned, wallet_balance"),
        supabase.from("withdrawal_requests").select("amount").eq("status", "approved"),
      ])

      const totalEarnings = earningsData?.reduce((sum, user) => sum + (user.total_earned || 0), 0) || 0
      const totalWithdrawn = withdrawnData?.reduce((sum, req) => sum + req.amount, 0) || 0

      setStats({
        totalUsers: totalUsers || 0,
        activeUsers: activeUsers || 0,
        totalEarnings,
        pendingWithdrawals: pendingWithdrawals || 0,
        totalMembers: totalMembers || 0,
        todaySignups: todaySignups || 0,
        totalWithdrawn,
        pendingMemberships: pendingMemberships || 0,
        totalTasks: totalTasks || 0,
        activeTasks: activeTasks || 0,
        todayLogins: todayLogins || 0,
        totalTransactions: totalTransactions || 0,
      })
    } catch (error) {
      console.error("Error fetching stats:", error)
    }
  }

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100)

      if (error) throw error
      setUsers(data || [])
    } catch (error) {
      console.error("Error fetching users:", error)
    }
  }

  const fetchTasks = async () => {
    try {
      const { data, error } = await supabase.from("tasks").select("*").order("created_at", { ascending: false })

      if (error) throw error
      setTasks(data || [])
    } catch (error) {
      console.error("Error fetching tasks:", error)
    }
  }

  const fetchWithdrawals = async () => {
    try {
      const { data, error } = await supabase
        .from("withdrawal_requests")
        .select(`
          *,
          users (
            full_name,
            email,
            phone
          )
        `)
        .order("created_at", { ascending: false })

      if (error) throw error
      setWithdrawalRequests(data || [])
    } catch (error) {
      console.error("Error fetching withdrawals:", error)
    }
  }

  const fetchMemberships = async () => {
    try {
      const { data, error } = await supabase
        .from("membership_requests")
        .select(`
          *,
          users (
            full_name,
            email,
            phone
          )
        `)
        .order("created_at", { ascending: false })

      if (error) throw error
      setMembershipRequests(data || [])
    } catch (error) {
      console.error("Error fetching memberships:", error)
    }
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const { error } = await supabase.from("tasks").insert({
        ...taskForm,
        image_url: `/placeholder.svg?height=100&width=100&text=${taskForm.task_type}`,
      })

      if (error) throw error

      toast.success("Task created successfully!")
      setTaskForm({
        title: "",
        description: "",
        task_type: "survey",
        reward_amount: 0,
        external_url: "",
        category: "general",
        difficulty_level: "easy",
        estimated_time: 5,
        priority: 1,
      })
      await fetchTasks()
      await fetchStats()
    } catch (error: any) {
      toast.error("Failed to create task: " + error.message)
    }
  }

  const handleUpdateTask = async (taskId: string, updates: Partial<Task>) => {
    try {
      const { error } = await supabase.from("tasks").update(updates).eq("id", taskId)

      if (error) throw error

      toast.success("Task updated successfully!")
      await fetchTasks()
      await fetchStats()
    } catch (error: any) {
      toast.error("Failed to update task: " + error.message)
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Are you sure you want to delete this task?")) return

    try {
      const { error } = await supabase.from("tasks").delete().eq("id", taskId)

      if (error) throw error

      toast.success("Task deleted successfully!")
      await fetchTasks()
      await fetchStats()
    } catch (error: any) {
      toast.error("Failed to delete task: " + error.message)
    }
  }

  const handleUserStatusChange = async (userId: string, newStatus: string) => {
    try {
      const { error } = await supabase.from("users").update({ status: newStatus }).eq("id", userId)

      if (error) throw error

      toast.success(`User status updated to ${newStatus}`)
      await fetchUsers()
      await fetchStats()
    } catch (error: any) {
      toast.error("Failed to update user status: " + error.message)
    }
  }

  const handleMembershipAction = async (requestId: string, action: "approve" | "reject", notes = "") => {
    try {
      const request = membershipRequests.find((r) => r.id === requestId)
      if (!request) return

      // Update membership request
      const { error: updateError } = await supabase
        .from("membership_requests")
        .update({
          status: action === "approve" ? "approved" : "rejected",
          admin_notes: notes,
          admin_id: currentAdmin.id,
          processed_at: new Date().toISOString(),
        })
        .eq("id", requestId)

      if (updateError) throw updateError

      // If approved, update user membership
      if (action === "approve") {
        const { error: userError } = await supabase.from("users").update({ is_member: true }).eq("id", request.user_id)

        if (userError) throw userError

        // Add transaction
        await supabase.from("transactions").insert({
          user_id: request.user_id,
          type: "membership",
          amount: -request.amount,
          description: "Premium membership activated",
          utr_number: request.utr_number,
        })
      }

      toast.success(`Membership request ${action}d successfully`)
      await fetchMemberships()
      await fetchStats()
    } catch (error: any) {
      toast.error(`Failed to ${action} membership request: ` + error.message)
    }
  }

  const handleWithdrawalAction = async (requestId: string, action: "approve" | "reject", notes = "") => {
    try {
      const { error } = await supabase
        .from("withdrawal_requests")
        .update({
          status: action === "approve" ? "approved" : "rejected",
          admin_notes: notes,
          admin_id: currentAdmin.id,
          processed_at: new Date().toISOString(),
        })
        .eq("id", requestId)

      if (error) throw error

      toast.success(`Withdrawal request ${action}d successfully`)
      await fetchWithdrawals()
      await fetchStats()
    } catch (error: any) {
      toast.error(`Failed to ${action} withdrawal request: ` + error.message)
    }
  }

  const handleLogout = async () => {
    try {
      localStorage.removeItem("admin_session")
      await supabase.auth.signOut()
      router.push("/auth/login")
      toast.success("Logged out successfully")
    } catch (error) {
      toast.error("Failed to logout")
    }
  }

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: { variant: "secondary" as const, icon: Clock, color: "text-yellow-600" },
      approved: { variant: "default" as const, icon: CheckCircle, color: "text-green-600" },
      rejected: { variant: "destructive" as const, icon: XCircle, color: "text-red-600" },
      active: { variant: "default" as const, icon: CheckCircle, color: "text-green-600" },
      inactive: { variant: "secondary" as const, icon: XCircle, color: "text-gray-600" },
    }

    const config = variants[status as keyof typeof variants] || variants.pending
    const Icon = config.icon

    return (
      <Badge variant={config.variant} className="flex items-center space-x-1">
        <Icon className="w-3 h-3" />
        <span className="capitalize">{status}</span>
      </Badge>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 text-white shadow-2xl">
        <div className="container mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2 flex items-center">
                <Shield className="w-8 h-8 mr-3" />
                Admin Dashboard
              </h1>
              <p className="text-blue-200 text-lg">Welcome back, {currentAdmin?.full_name}</p>
              <Badge className="mt-2 bg-red-600 hover:bg-red-700">Master Administrator</Badge>
            </div>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10 bg-transparent"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm">Total Users</p>
                  <p className="text-3xl font-bold">{stats.totalUsers}</p>
                </div>
                <Users className="w-8 h-8 text-blue-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm">Active Users</p>
                  <p className="text-3xl font-bold">{stats.activeUsers}</p>
                </div>
                <UserCheck className="w-8 h-8 text-green-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-500 to-orange-500 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-yellow-100 text-sm">Premium Members</p>
                  <p className="text-3xl font-bold">{stats.totalMembers}</p>
                </div>
                <Crown className="w-8 h-8 text-yellow-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm">Total Earnings</p>
                  <p className="text-2xl font-bold">{formatCurrency(stats.totalEarnings)}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-purple-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-red-100 text-sm">Pending Requests</p>
                  <p className="text-3xl font-bold">{stats.pendingWithdrawals + stats.pendingMemberships}</p>
                </div>
                <AlertTriangle className="w-8 h-8 text-red-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-indigo-100 text-sm">Active Tasks</p>
                  <p className="text-3xl font-bold">{stats.activeTasks}</p>
                </div>
                <Gift className="w-8 h-8 text-indigo-200" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 bg-white shadow-lg rounded-lg p-1">
            <TabsTrigger value="overview" className="flex items-center space-x-2">
              <BarChart3 className="w-4 h-4" />
              <span>Overview</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center space-x-2">
              <Users className="w-4 h-4" />
              <span>Users</span>
            </TabsTrigger>
            <TabsTrigger value="tasks" className="flex items-center space-x-2">
              <Gift className="w-4 h-4" />
              <span>Tasks</span>
            </TabsTrigger>
            <TabsTrigger value="memberships" className="flex items-center space-x-2">
              <Crown className="w-4 h-4" />
              <span>Memberships</span>
            </TabsTrigger>
            <TabsTrigger value="withdrawals" className="flex items-center space-x-2">
              <Wallet className="w-4 h-4" />
              <span>Withdrawals</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center space-x-2">
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Activity className="w-5 h-5 mr-2 text-blue-600" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <UserCheck className="w-5 h-5 text-green-600" />
                        <span className="text-sm">New users today</span>
                      </div>
                      <Badge className="bg-green-600">{stats.todaySignups}</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Activity className="w-5 h-5 text-blue-600" />
                        <span className="text-sm">Today's logins</span>
                      </div>
                      <Badge className="bg-blue-600">{stats.todayLogins}</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <DollarSign className="w-5 h-5 text-purple-600" />
                        <span className="text-sm">Total transactions</span>
                      </div>
                      <Badge className="bg-purple-600">{stats.totalTransactions}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <AlertTriangle className="w-5 h-5 mr-2 text-orange-600" />
                    Pending Actions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Wallet className="w-5 h-5 text-orange-600" />
                        <span className="text-sm">Withdrawal requests</span>
                      </div>
                      <Badge className="bg-orange-600">{stats.pendingWithdrawals}</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Crown className="w-5 h-5 text-yellow-600" />
                        <span className="text-sm">Membership requests</span>
                      </div>
                      <Badge className="bg-yellow-600">{stats.pendingMemberships}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Users className="w-5 h-5 mr-2" />
                    User Management ({users.length})
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3">User</th>
                        <th className="text-left p-3">Contact</th>
                        <th className="text-left p-3">Wallet</th>
                        <th className="text-left p-3">Status</th>
                        <th className="text-left p-3">Activity</th>
                        <th className="text-left p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.slice(0, 20).map((user) => (
                        <tr key={user.id} className="border-b hover:bg-gray-50">
                          <td className="p-3">
                            <div>
                              <p className="font-medium">{user.full_name}</p>
                              <p className="text-sm text-gray-500">{user.email}</p>
                              {user.is_member && <Badge className="mt-1 bg-yellow-500">Premium</Badge>}
                              {user.is_admin && <Badge className="mt-1 bg-red-500">Admin</Badge>}
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="text-sm">
                              <p className="flex items-center">
                                <Phone className="w-3 h-3 mr-1" />
                                {user.phone || "N/A"}
                              </p>
                              <p className="flex items-center mt-1">
                                <Calendar className="w-3 h-3 mr-1" />
                                {new Date(user.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="text-sm">
                              <p className="font-medium text-green-600">{formatCurrency(user.wallet_balance)}</p>
                              <p className="text-gray-500">Earned: {formatCurrency(user.total_earned)}</p>
                            </div>
                          </td>
                          <td className="p-3">{getStatusBadge(user.status)}</td>
                          <td className="p-3">
                            <div className="text-sm">
                              <p>Streak: {user.signin_streak} days</p>
                              <p>Logins: {user.login_count || 0}</p>
                              <p className="text-gray-500">
                                Last: {user.last_login ? new Date(user.last_login).toLocaleDateString() : "Never"}
                              </p>
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleUserStatusChange(user.id, user.status === "active" ? "inactive" : "active")
                                }
                              >
                                {user.status === "active" ? (
                                  <UserX className="w-4 h-4" />
                                ) : (
                                  <UserCheck className="w-4 h-4" />
                                )}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tasks Tab */}
          <TabsContent value="tasks" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Create Task Form */}
              <Card className="shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Plus className="w-5 h-5 mr-2" />
                    {editingTask ? "Edit Task" : "Create New Task"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateTask} className="space-y-4">
                    <div>
                      <Label htmlFor="title">Task Title</Label>
                      <Input
                        id="title"
                        value={taskForm.title}
                        onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={taskForm.description}
                        onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                        rows={3}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="task_type">Task Type</Label>
                        <Select
                          value={taskForm.task_type}
                          onValueChange={(value) => setTaskForm({ ...taskForm, task_type: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="survey">Survey</SelectItem>
                            <SelectItem value="ad_view">Watch Ad</SelectItem>
                            <SelectItem value="social_follow">Social Follow</SelectItem>
                            <SelectItem value="app_download">App Download</SelectItem>
                            <SelectItem value="daily_signin">Daily Signin</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="reward_amount">Reward Amount (₹)</Label>
                        <Input
                          id="reward_amount"
                          type="number"
                          value={taskForm.reward_amount}
                          onChange={(e) => setTaskForm({ ...taskForm, reward_amount: Number(e.target.value) })}
                          min="1"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="external_url">External URL (Optional)</Label>
                      <Input
                        id="external_url"
                        type="url"
                        value={taskForm.external_url}
                        onChange={(e) => setTaskForm({ ...taskForm, external_url: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="category">Category</Label>
                        <Select
                          value={taskForm.category}
                          onValueChange={(value) => setTaskForm({ ...taskForm, category: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="general">General</SelectItem>
                            <SelectItem value="social">Social Media</SelectItem>
                            <SelectItem value="survey">Survey</SelectItem>
                            <SelectItem value="entertainment">Entertainment</SelectItem>
                            <SelectItem value="education">Education</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="difficulty">Difficulty</Label>
                        <Select
                          value={taskForm.difficulty_level}
                          onValueChange={(value) => setTaskForm({ ...taskForm, difficulty_level: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="easy">Easy</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="hard">Hard</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="estimated_time">Time (min)</Label>
                        <Input
                          id="estimated_time"
                          type="number"
                          value={taskForm.estimated_time}
                          onChange={(e) => setTaskForm({ ...taskForm, estimated_time: Number(e.target.value) })}
                          min="1"
                        />
                      </div>
                    </div>
                    <Button type="submit" className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      {editingTask ? "Update Task" : "Create Task"}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* Task Statistics */}
              <Card className="shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <BarChart3 className="w-5 h-5 mr-2" />
                    Task Statistics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <span>Total Tasks</span>
                      <Badge className="bg-blue-600">{stats.totalTasks}</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <span>Active Tasks</span>
                      <Badge className="bg-green-600">{stats.activeTasks}</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                      <span>Inactive Tasks</span>
                      <Badge className="bg-orange-600">{stats.totalTasks - stats.activeTasks}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Tasks List */}
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle>All Tasks ({tasks.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {tasks.map((task) => (
                    <Card
                      key={task.id}
                      className={`border-2 ${task.is_active ? "border-green-200" : "border-gray-200"}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-semibold">{task.title}</h4>
                            <p className="text-sm text-gray-600 capitalize">{task.task_type.replace("_", " ")}</p>
                          </div>
                          <div className="flex space-x-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUpdateTask(task.id, { is_active: !task.is_active })}
                            >
                              {task.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleDeleteTask(task.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{task.description}</p>
                        <div className="flex items-center justify-between">
                          <Badge className="bg-green-600">{formatCurrency(task.reward_amount)}</Badge>
                          {getStatusBadge(task.is_active ? "active" : "inactive")}
                        </div>
                        <div className="mt-2 text-xs text-gray-500">
                          <p>Category: {task.category}</p>
                          <p>Difficulty: {task.difficulty_level}</p>
                          <p>Time: {task.estimated_time} min</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Membership Requests Tab */}
          <TabsContent value="memberships" className="space-y-6">
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Crown className="w-5 h-5 mr-2" />
                  Membership Payment Verification ({membershipRequests.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {membershipRequests.length === 0 ? (
                  <div className="text-center py-8">
                    <Crown className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No membership requests</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {membershipRequests.map((request) => (
                      <Card key={request.id} className="border-l-4 border-l-yellow-500">
                        <CardContent className="p-6">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <h4 className="font-bold text-lg mb-3">User Information</h4>
                              <div className="space-y-2 text-sm">
                                <p>
                                  <strong>Name:</strong> {request.users.full_name}
                                </p>
                                <p>
                                  <strong>Email:</strong> {request.users.email}
                                </p>
                                <p>
                                  <strong>Phone:</strong> {request.users.phone || "Not provided"}
                                </p>
                              </div>
                            </div>
                            <div>
                              <h4 className="font-bold text-lg mb-3">Payment Details</h4>
                              <div className="space-y-2 text-sm">
                                <p>
                                  <strong>Amount:</strong>{" "}
                                  <span className="text-2xl font-bold text-green-600">
                                    {formatCurrency(request.amount)}
                                  </span>
                                </p>
                                <p>
                                  <strong>Method:</strong> {request.payment_method.toUpperCase()}
                                </p>
                                <p>
                                  <strong>UTR:</strong>{" "}
                                  <code className="bg-gray-100 px-2 py-1 rounded">{request.utr_number}</code>
                                </p>
                                <p>
                                  <strong>Status:</strong> {getStatusBadge(request.status)}
                                </p>
                                <p>
                                  <strong>Date:</strong> {new Date(request.created_at).toLocaleString()}
                                </p>
                              </div>
                            </div>
                          </div>

                          {request.status === "pending" && (
                            <div className="mt-6 pt-4 border-t">
                              <div className="flex space-x-3">
                                <Button
                                  onClick={() =>
                                    handleMembershipAction(request.id, "approve", "Payment verified and approved")
                                  }
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  <CheckCircle className="w-4 h-4 mr-2" />
                                  Approve & Activate
                                </Button>
                                <Button
                                  variant="destructive"
                                  onClick={() =>
                                    handleMembershipAction(request.id, "reject", "Payment verification failed")
                                  }
                                >
                                  <XCircle className="w-4 h-4 mr-2" />
                                  Reject Payment
                                </Button>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Withdrawals Tab */}
          <TabsContent value="withdrawals" className="space-y-6">
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Wallet className="w-5 h-5 mr-2" />
                  Withdrawal Requests ({withdrawalRequests.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {withdrawalRequests.length === 0 ? (
                  <div className="text-center py-8">
                    <Wallet className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No withdrawal requests</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {withdrawalRequests.map((request) => (
                      <Card key={request.id} className="border-l-4 border-l-blue-500">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium">{request.users.full_name}</h4>
                              <p className="text-sm text-gray-500">{request.users.email}</p>
                              <p className="text-sm text-gray-500">UPI: {request.upi_id}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xl font-bold text-green-600">{formatCurrency(request.amount)}</p>
                              {getStatusBadge(request.status)}
                              <p className="text-xs text-gray-500 mt-1">
                                {new Date(request.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>

                          {request.status === "pending" && (
                            <div className="mt-4 pt-4 border-t flex space-x-2">
                              <Button
                                size="sm"
                                onClick={() => handleWithdrawalAction(request.id, "approve", "Withdrawal approved")}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleWithdrawalAction(request.id, "reject", "Withdrawal rejected")}
                              >
                                <XCircle className="w-4 h-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          )}

                          {request.admin_notes && (
                            <div className="mt-3 p-2 bg-gray-50 rounded text-sm">
                              <strong>Admin Notes:</strong> {request.admin_notes}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Settings className="w-5 h-5 mr-2" />
                    App Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Membership Price (₹)</Label>
                      <Input type="number" defaultValue="100" />
                    </div>
                    <div>
                      <Label>Referral Bonus (₹)</Label>
                      <Input type="number" defaultValue="100" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Min Withdrawal (₹)</Label>
                      <Input type="number" defaultValue="200" />
                    </div>
                    <div>
                      <Label>Max Withdrawal (₹)</Label>
                      <Input type="number" defaultValue="10000" />
                    </div>
                  </div>
                  <div>
                    <Label>Support Email</Label>
                    <Input type="email" defaultValue="support@earnmax.com" />
                  </div>
                  <div>
                    <Label>Support Phone</Label>
                    <Input type="tel" defaultValue="+91-9876543210" />
                  </div>
                  <Button className="w-full bg-blue-600 hover:bg-blue-700">
                    <Settings className="w-4 h-4 mr-2" />
                    Save Settings
                  </Button>
                </CardContent>
              </Card>

              <Card className="shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Bell className="w-5 h-5 mr-2" />
                    System Notifications
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Notification Title</Label>
                    <Input placeholder="Enter notification title" />
                  </div>
                  <div>
                    <Label>Message</Label>
                    <Textarea placeholder="Enter notification message" rows={3} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Type</Label>
                      <Select defaultValue="info">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="info">Info</SelectItem>
                          <SelectItem value="success">Success</SelectItem>
                          <SelectItem value="warning">Warning</SelectItem>
                          <SelectItem value="error">Error</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Target</Label>
                      <Select defaultValue="all">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Users</SelectItem>
                          <SelectItem value="members">Premium Members</SelectItem>
                          <SelectItem value="free_users">Free Users</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button className="w-full bg-purple-600 hover:bg-purple-700">
                    <Bell className="w-4 h-4 mr-2" />
                    Send Notification
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* System Information */}
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Activity className="w-5 h-5 mr-2" />
                  System Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{stats.totalUsers}</p>
                    <p className="text-sm text-gray-600">Total Users</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">{stats.totalTasks}</p>
                    <p className="text-sm text-gray-600">Total Tasks</p>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <p className="text-2xl font-bold text-purple-600">{formatCurrency(stats.totalEarnings)}</p>
                    <p className="text-sm text-gray-600">Total Earnings</p>
                  </div>
                  <div className="text-center p-4 bg-orange-50 rounded-lg">
                    <p className="text-2xl font-bold text-orange-600">{stats.totalTransactions}</p>
                    <p className="text-sm text-gray-600">Transactions</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
