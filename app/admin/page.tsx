"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { supabase } from "@/lib/supabase"
import { formatCurrency } from "@/lib/utils"
import { toast } from "sonner"
import { Users, Wallet, TrendingUp, CheckCircle, XCircle, Clock, Crown, Gift } from "lucide-react"

interface AdminStats {
  totalUsers: number
  totalEarnings: number
  pendingWithdrawals: number
  totalMembers: number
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
  }
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalEarnings: 0,
    pendingWithdrawals: 0,
    totalMembers: 0,
  })
  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [processingWithdrawal, setProcessingWithdrawal] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    checkAdminAccess()
  }, [])

  const checkAdminAccess = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) {
        router.push("/auth/login")
        return
      }

      // Check if user is admin
      const { data: userData } = await supabase.from("users").select("is_admin").eq("id", session.user.id).single()

      if (!userData?.is_admin) {
        toast.error("Access denied. Admin privileges required.")
        router.push("/dashboard")
        return
      }

      await fetchAdminData()
    } catch (error) {
      toast.error("Failed to verify admin access")
      router.push("/dashboard")
    }
  }

  const fetchAdminData = async () => {
    try {
      // Fetch stats
      const { count: totalUsers } = await supabase.from("users").select("*", { count: "exact", head: true })

      const { count: totalMembers } = await supabase
        .from("users")
        .select("*", { count: "exact", head: true })
        .eq("is_member", true)

      const { data: earningsData } = await supabase.from("users").select("total_earned")

      const totalEarnings = earningsData?.reduce((sum, user) => sum + (user.total_earned || 0), 0) || 0

      const { count: pendingWithdrawals } = await supabase
        .from("withdrawal_requests")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending")

      setStats({
        totalUsers: totalUsers || 0,
        totalEarnings,
        pendingWithdrawals: pendingWithdrawals || 0,
        totalMembers: totalMembers || 0,
      })

      // Fetch withdrawal requests
      const { data: withdrawalsData } = await supabase
        .from("withdrawal_requests")
        .select(`
          *,
          users (
            full_name,
            email
          )
        `)
        .order("created_at", { ascending: false })

      setWithdrawalRequests(withdrawalsData || [])
    } catch (error) {
      toast.error("Failed to load admin data")
    } finally {
      setLoading(false)
    }
  }

  const handleWithdrawalAction = async (requestId: string, action: "approve" | "reject", notes?: string) => {
    setProcessingWithdrawal(requestId)

    try {
      const { error } = await supabase
        .from("withdrawal_requests")
        .update({
          status: action === "approve" ? "approved" : "rejected",
          admin_notes: notes,
          processed_at: new Date().toISOString(),
        })
        .eq("id", requestId)

      if (error) throw error

      // Update local state
      setWithdrawalRequests((prev) =>
        prev.map((req) =>
          req.id === requestId
            ? { ...req, status: action === "approve" ? "approved" : "rejected", admin_notes: notes }
            : req,
        ),
      )

      toast.success(`Withdrawal request ${action}d successfully`)
      await fetchAdminData() // Refresh stats
    } catch (error) {
      toast.error(`Failed to ${action} withdrawal request`)
    } finally {
      setProcessingWithdrawal(null)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="secondary">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        )
      case "approved":
        return (
          <Badge className="bg-green-600">
            <CheckCircle className="w-3 h-3 mr-1" />
            Approved
          </Badge>
        )
      case "rejected":
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
          </Badge>
        )
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white p-6">
        <h1 className="text-2xl font-bold mb-2">Admin Dashboard</h1>
        <p className="text-gray-300">Manage users, withdrawals, and system settings</p>
      </div>

      {/* Stats Cards */}
      <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="w-8 h-8 text-blue-600" />
              <div>
                <p className="text-sm text-gray-600">Total Users</p>
                <p className="text-2xl font-bold">{stats.totalUsers}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Crown className="w-8 h-8 text-yellow-600" />
              <div>
                <p className="text-sm text-gray-600">Premium Members</p>
                <p className="text-2xl font-bold">{stats.totalMembers}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-8 h-8 text-green-600" />
              <div>
                <p className="text-sm text-gray-600">Total Earnings</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.totalEarnings)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Wallet className="w-8 h-8 text-red-600" />
              <div>
                <p className="text-sm text-gray-600">Pending Withdrawals</p>
                <p className="text-2xl font-bold">{stats.pendingWithdrawals}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="p-6">
        <Tabs defaultValue="withdrawals" className="space-y-6">
          <TabsList>
            <TabsTrigger value="withdrawals">Withdrawal Requests</TabsTrigger>
            <TabsTrigger value="users">User Management</TabsTrigger>
            <TabsTrigger value="tasks">Task Management</TabsTrigger>
          </TabsList>

          <TabsContent value="withdrawals">
            <Card>
              <CardHeader>
                <CardTitle>Withdrawal Requests</CardTitle>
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
                      <div key={request.id} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-medium">{request.users.full_name}</h4>
                            <p className="text-sm text-gray-500">{request.users.email}</p>
                            <p className="text-sm text-gray-500">UPI: {request.upi_id}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold text-green-600">{formatCurrency(request.amount)}</p>
                            {getStatusBadge(request.status)}
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                          <span>Requested: {new Date(request.created_at).toLocaleDateString()}</span>
                        </div>

                        {request.status === "pending" && (
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              onClick={() => handleWithdrawalAction(request.id, "approve")}
                              disabled={processingWithdrawal === request.id}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleWithdrawalAction(request.id, "reject", "Rejected by admin")}
                              disabled={processingWithdrawal === request.id}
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
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">User management features coming soon</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tasks">
            <Card>
              <CardHeader>
                <CardTitle>Task Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Gift className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Task management features coming soon</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
