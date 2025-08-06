"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import BottomNav from "@/components/bottom-nav"
import { supabase } from "@/lib/supabase"
import { formatCurrency } from "@/lib/utils"
import { toast } from "sonner"
import { Wallet, Gift, Users, TrendingUp, Calendar, Star, Zap, Crown } from "lucide-react"

interface UserData {
  id: string
  full_name: string
  wallet_balance: number
  total_earned: number
  referral_code: string
  is_member: boolean
  daily_spin_used: boolean
  signin_streak: number
}

export default function DashboardPage() {
  const [user, setUser] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      // Check for temporary session first
      const tempSession = localStorage.getItem("temp_user_session")
      if (tempSession) {
        const tempUser = JSON.parse(tempSession)
        if (tempUser.temp) {
          // Fetch user data from database
          const { data: userData } = await supabase.from("users").select("*").eq("id", tempUser.id).single()

          if (userData) {
            setUser(userData)
            setLoading(false)
            return
          }
        }
      }

      // Check regular Supabase session
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        router.push("/auth/login")
        return
      }

      await fetchUserData(session.user.id)
    } catch (error) {
      console.error("Auth check error:", error)
      router.push("/auth/login")
    }
  }

  const fetchUserData = async (userId: string) => {
    try {
      const { data, error } = await supabase.from("users").select("*").eq("id", userId).single()

      if (error) throw error
      setUser(data)
    } catch (error) {
      toast.error("Failed to load user data")
    } finally {
      setLoading(false)
    }
  }

  const handleDailySignin = async () => {
    if (!user) return

    try {
      const today = new Date().toISOString().split("T")[0]
      const reward = 10 + user.signin_streak * 2 // Increasing reward with streak

      // Update user signin data
      const { error: updateError } = await supabase
        .from("users")
        .update({
          last_daily_signin: today,
          signin_streak: user.signin_streak + 1,
          wallet_balance: user.wallet_balance + reward,
          total_earned: user.total_earned + reward,
        })
        .eq("id", user.id)

      if (updateError) throw updateError

      // Add transaction
      await supabase.from("transactions").insert({
        user_id: user.id,
        type: "daily_reward",
        amount: reward,
        description: `Daily signin reward (${user.signin_streak + 1} day streak)`,
      })

      setUser((prev) =>
        prev
          ? {
              ...prev,
              wallet_balance: prev.wallet_balance + reward,
              total_earned: prev.total_earned + reward,
              signin_streak: prev.signin_streak + 1,
            }
          : null,
      )

      toast.success(`Daily signin complete! Earned ${formatCurrency(reward)}`)
    } catch (error) {
      toast.error("Failed to process daily signin")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!user) return null

  const today = new Date().toISOString().split("T")[0]
  const canSignin = user.last_daily_signin !== today

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-b-3xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold">Hello, {user.full_name}!</h1>
            <p className="text-blue-100">Ready to earn today?</p>
          </div>
          {user.is_member && (
            <Badge className="bg-yellow-500 text-yellow-900">
              <Crown className="w-4 h-4 mr-1" />
              Premium
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-white/10 border-white/20">
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Wallet className="w-5 h-5 text-white" />
                <div>
                  <p className="text-sm text-blue-100">Wallet Balance</p>
                  <p className="text-xl font-bold">{formatCurrency(user.wallet_balance)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/10 border-white/20">
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-white" />
                <div>
                  <p className="text-sm text-blue-100">Total Earned</p>
                  <p className="text-xl font-bold">{formatCurrency(user.total_earned)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-6 space-y-4">
        <h2 className="text-lg font-semibold">Quick Actions</h2>

        <div className="grid grid-cols-2 gap-4">
          {canSignin && (
            <Button onClick={handleDailySignin} className="h-20 flex-col space-y-2 bg-green-600 hover:bg-green-700">
              <Calendar className="w-6 h-6" />
              <span className="text-sm">Daily Signin</span>
              <span className="text-xs">+{formatCurrency(10 + user.signin_streak * 2)}</span>
            </Button>
          )}

          {!user.daily_spin_used && (
            <Button
              onClick={() => router.push("/rewards")}
              className="h-20 flex-col space-y-2 bg-purple-600 hover:bg-purple-700"
            >
              <Zap className="w-6 h-6" />
              <span className="text-sm">Daily Spin</span>
              <span className="text-xs">Free spin!</span>
            </Button>
          )}

          <Button
            onClick={() => router.push("/tasks")}
            className="h-20 flex-col space-y-2 bg-blue-600 hover:bg-blue-700"
          >
            <Gift className="w-6 h-6" />
            <span className="text-sm">View Tasks</span>
            <span className="text-xs">Earn more</span>
          </Button>

          <Button
            onClick={() => router.push("/profile")}
            className="h-20 flex-col space-y-2 bg-orange-600 hover:bg-orange-700"
          >
            <Users className="w-6 h-6" />
            <span className="text-sm">Refer Friends</span>
            <span className="text-xs">Code: {user.referral_code}</span>
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 mt-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center">
                <Star className="w-5 h-5 mr-2 text-yellow-500" />
                Signin Streak
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-blue-600">{user.signin_streak} days</span>
                <Badge variant="secondary">Keep it up!</Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Membership Promotion */}
        {!user.is_member && (
          <Card className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-lg">Upgrade to Premium</h3>
                  <p className="text-sm opacity-90">Get 2x rewards on all tasks!</p>
                  <p className="text-sm opacity-90">Only ₹100 for lifetime</p>
                </div>
                <Button
                  onClick={() => router.push("/membership")}
                  variant="secondary"
                  className="bg-white text-orange-600 hover:bg-gray-100"
                >
                  Upgrade
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <BottomNav />
    </div>
  )
}
