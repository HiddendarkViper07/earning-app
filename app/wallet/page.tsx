"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import BottomNav from "@/components/bottom-nav"
import { supabase } from "@/lib/supabase"
import { formatCurrency } from "@/lib/utils"
import { toast } from "sonner"
import { Wallet, ArrowUpRight, ArrowDownLeft, Clock, CheckCircle, XCircle, CreditCard, History } from "lucide-react"

interface Transaction {
  id: string
  type: string
  amount: number
  status: string
  description: string
  created_at: string
}

interface WithdrawalRequest {
  id: string
  amount: number
  upi_id: string
  status: string
  created_at: string
  admin_notes?: string
}

export default function WalletPage() {
  const [walletBalance, setWalletBalance] = useState(0)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [withdrawAmount, setWithdrawAmount] = useState("")
  const [upiId, setUpiId] = useState("")
  const [submittingWithdrawal, setSubmittingWithdrawal] = useState(false)

  useEffect(() => {
    fetchWalletData()
  }, [])

  const fetchWalletData = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) return

      // Fetch user wallet balance
      const { data: userData } = await supabase
        .from("users")
        .select("wallet_balance")
        .eq("id", session.user.id)
        .single()

      if (userData) {
        setWalletBalance(userData.wallet_balance)
      }

      // Fetch transactions
      const { data: transactionsData } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(20)

      if (transactionsData) {
        setTransactions(transactionsData)
      }

      // Fetch withdrawal requests
      const { data: withdrawalsData } = await supabase
        .from("withdrawal_requests")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })

      if (withdrawalsData) {
        setWithdrawalRequests(withdrawalsData)
      }
    } catch (error) {
      toast.error("Failed to load wallet data")
    } finally {
      setLoading(false)
    }
  }

  const handleWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault()

    const amount = Number.parseFloat(withdrawAmount)
    if (amount < 200) {
      toast.error("Minimum withdrawal amount is ₹200")
      return
    }

    if (amount > walletBalance) {
      toast.error("Insufficient balance")
      return
    }

    if (!upiId.trim()) {
      toast.error("Please enter UPI ID")
      return
    }

    setSubmittingWithdrawal(true)

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) return

      // Create withdrawal request
      const { error } = await supabase.from("withdrawal_requests").insert({
        user_id: session.user.id,
        amount: amount,
        upi_id: upiId,
      })

      if (error) throw error

      // Deduct amount from wallet (pending status)
      const { error: walletError } = await supabase
        .from("users")
        .update({ wallet_balance: walletBalance - amount })
        .eq("id", session.user.id)

      if (walletError) throw walletError

      // Add transaction record
      await supabase.from("transactions").insert({
        user_id: session.user.id,
        type: "withdrawal",
        amount: -amount,
        status: "pending",
        description: `Withdrawal request to ${upiId}`,
      })

      setWalletBalance((prev) => prev - amount)
      setWithdrawAmount("")
      setUpiId("")

      toast.success("Withdrawal request submitted successfully!")
      fetchWalletData()
    } catch (error) {
      toast.error("Failed to submit withdrawal request")
    } finally {
      setSubmittingWithdrawal(false)
    }
  }

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "withdrawal":
        return <ArrowUpRight className="w-4 h-4 text-red-500" />
      case "deposit":
        return <ArrowDownLeft className="w-4 h-4 text-green-500" />
      default:
        return <ArrowDownLeft className="w-4 h-4 text-green-500" />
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
      case "completed":
        return (
          <Badge className="bg-green-600">
            <CheckCircle className="w-3 h-3 mr-1" />
            Completed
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pb-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-b-3xl">
        <h1 className="text-2xl font-bold mb-2">My Wallet</h1>
        <div className="bg-white/10 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Available Balance</p>
              <p className="text-3xl font-bold">{formatCurrency(walletBalance)}</p>
            </div>
            <Wallet className="w-12 h-12 text-white/80" />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <Tabs defaultValue="withdraw" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="withdraw">Withdraw</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          <TabsContent value="withdraw" className="space-y-6">
            {/* Withdrawal Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CreditCard className="w-5 h-5 mr-2" />
                  Withdraw Funds
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleWithdrawal} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="amount">Withdrawal Amount</Label>
                    <Input
                      id="amount"
                      type="number"
                      placeholder="Enter amount (Min: ₹200)"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      min="200"
                      max={walletBalance}
                      required
                    />
                    <p className="text-xs text-gray-500">
                      Minimum withdrawal: ₹200 | Available: {formatCurrency(walletBalance)}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="upi">UPI ID</Label>
                    <Input
                      id="upi"
                      type="text"
                      placeholder="Enter your UPI ID (e.g., user@paytm)"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={submittingWithdrawal || walletBalance < 200}>
                    {submittingWithdrawal ? "Processing..." : "Submit Withdrawal Request"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Withdrawal Requests */}
            {withdrawalRequests.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Recent Withdrawal Requests</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {withdrawalRequests.slice(0, 3).map((request) => (
                    <div key={request.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">{formatCurrency(request.amount)}</p>
                        <p className="text-sm text-gray-500">{request.upi_id}</p>
                        <p className="text-xs text-gray-400">{new Date(request.created_at).toLocaleDateString()}</p>
                      </div>
                      {getStatusBadge(request.status)}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <History className="w-5 h-5 mr-2" />
                  Transaction History
                </CardTitle>
              </CardHeader>
              <CardContent>
                {transactions.length === 0 ? (
                  <div className="text-center py-8">
                    <History className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No transactions yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {transactions.map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          {getTransactionIcon(transaction.type)}
                          <div>
                            <p className="font-medium capitalize">{transaction.type.replace("_", " ")}</p>
                            <p className="text-sm text-gray-500">{transaction.description}</p>
                            <p className="text-xs text-gray-400">
                              {new Date(transaction.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${transaction.amount > 0 ? "text-green-600" : "text-red-600"}`}>
                            {transaction.amount > 0 ? "+" : ""}
                            {formatCurrency(Math.abs(transaction.amount))}
                          </p>
                          {getStatusBadge(transaction.status)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <BottomNav />
    </div>
  )
}
