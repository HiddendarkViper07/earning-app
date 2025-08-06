"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import BottomNav from "@/components/bottom-nav"
import { supabase } from "@/lib/supabase"
import { formatCurrency } from "@/lib/utils"
import { toast } from "sonner"
import { Share2, Crown, LogOut, Copy, Users, Gift, Settings, TrendingUp } from "lucide-react"

interface UserProfile {
  id: string
  full_name: string
  email: string
  phone: string
  referral_code: string
  wallet_balance: number
  total_earned: number
  is_member: boolean
  signin_streak: number
  created_at: string
}

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [referralCount, setReferralCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    fetchUserData()
  }, [])

  const fetchUserData = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) {
        router.push("/auth/login")
        return
      }

      // Fetch user profile
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("*")
        .eq("id", session.user.id)
        .single()

      if (userError) throw userError
      setUser(userData)

      // Fetch referral count
      const { count } = await supabase
        .from("users")
        .select("*", { count: "exact", head: true })
        .eq("referred_by", userData.referral_code)

      setReferralCount(count || 0)
    } catch (error) {
      toast.error("Failed to load profile data")
    } finally {
      setLoading(false)
    }
  }

  const handleCopyReferralCode = () => {
    if (user) {
      navigator.clipboard.writeText(user.referral_code)
      toast.success("Referral code copied to clipboard!")
    }
  }

  const handleShareReferral = async () => {
    if (!user) return

    const shareData = {
      title: "Join EarnMax and start earning!",
      text: `Use my referral code ${user.referral_code} to get ₹100 bonus when you sign up!`,
      url: `${window.location.origin}/auth/register?ref=${user.referral_code}`,
    }

    // Check if Web Share API is supported and available
    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData)
        toast.success("Referral link shared successfully!")
      } catch (error: any) {
        // Handle user cancellation or other errors
        if (error.name !== "AbortError") {
          console.error("Error sharing:", error)
          // Fallback to copy
          handleCopyReferralLink()
        }
      }
    } else {
      // Fallback for browsers that don't support Web Share API
      handleCopyReferralLink()
    }
  }

  const handleCopyReferralLink = () => {
    if (!user) return

    const referralLink = `${window.location.origin}/auth/register?ref=${user.referral_code}`

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(referralLink)
        .then(() => {
          toast.success("Referral link copied to clipboard!")
        })
        .catch(() => {
          // Fallback for older browsers
          fallbackCopyTextToClipboard(referralLink)
        })
    } else {
      // Fallback for older browsers
      fallbackCopyTextToClipboard(referralLink)
    }
  }

  const fallbackCopyTextToClipboard = (text: string) => {
    const textArea = document.createElement("textarea")
    textArea.value = text
    textArea.style.top = "0"
    textArea.style.left = "0"
    textArea.style.position = "fixed"
    textArea.style.opacity = "0"

    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()

    try {
      const successful = document.execCommand("copy")
      if (successful) {
        toast.success("Referral link copied to clipboard!")
      } else {
        toast.error("Failed to copy referral link")
      }
    } catch (err) {
      toast.error("Failed to copy referral link")
    }

    document.body.removeChild(textArea)
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      router.push("/auth/login")
      toast.success("Logged out successfully")
    } catch (error) {
      toast.error("Failed to logout")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pb-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-b-3xl">
        <div className="flex items-center space-x-4 mb-6">
          <Avatar className="w-16 h-16 border-4 border-white/20">
            <AvatarImage src="/placeholder-user.jpg" />
            <AvatarFallback className="bg-white/20 text-white text-xl">
              {user.full_name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold">{user.full_name}</h1>
            <p className="text-blue-100">{user.email}</p>
            {user.is_member && (
              <Badge className="mt-1 bg-yellow-500 text-yellow-900">
                <Crown className="w-3 h-3 mr-1" />
                Premium Member
              </Badge>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold">{formatCurrency(user.total_earned)}</p>
            <p className="text-xs text-blue-100">Total Earned</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{user.signin_streak}</p>
            <p className="text-xs text-blue-100">Day Streak</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{referralCount}</p>
            <p className="text-xs text-blue-100">Referrals</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-4">
        {/* Referral Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Share2 className="w-5 h-5 mr-2" />
              Refer & Earn
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600 mb-2">Your Referral Code</p>
              <div className="flex items-center justify-between bg-white p-3 rounded border">
                <span className="font-mono text-lg font-bold text-blue-600">{user.referral_code}</span>
                <Button size="sm" variant="outline" onClick={handleCopyReferralCode}>
                  <Copy className="w-4 h-4 mr-1" />
                  Copy
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <Users className="w-6 h-6 text-green-600 mx-auto mb-1" />
                <p className="text-sm font-medium">Friends Joined</p>
                <p className="text-xl font-bold text-green-600">{referralCount}</p>
              </div>
              <div className="text-center p-3 bg-purple-50 rounded-lg">
                <Gift className="w-6 h-6 text-purple-600 mx-auto mb-1" />
                <p className="text-sm font-medium">Bonus Earned</p>
                <p className="text-xl font-bold text-purple-600">{formatCurrency(referralCount * 50)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <Button onClick={handleShareReferral} className="w-full">
                <Share2 className="w-4 h-4 mr-2" />
                Share Referral Link
              </Button>

              <Button onClick={handleCopyReferralLink} variant="outline" className="w-full bg-transparent">
                <Copy className="w-4 h-4 mr-2" />
                Copy Referral Link
              </Button>
            </div>

            <div className="text-center text-sm text-gray-500">
              <p>Earn ₹50 for each friend who joins using your code!</p>
              <p>Your friends get ₹100 bonus too!</p>
            </div>
          </CardContent>
        </Card>

        {/* Account Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Account Statistics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Member Since</span>
              <span className="font-medium">{new Date(user.created_at).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Current Balance</span>
              <span className="font-bold text-green-600">{formatCurrency(user.wallet_balance)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Membership Status</span>
              <span className={`font-medium ${user.is_member ? "text-yellow-600" : "text-gray-500"}`}>
                {user.is_member ? "Premium" : "Free"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Phone Number</span>
              <span className="font-medium">{user.phone || "Not provided"}</span>
            </div>
          </CardContent>
        </Card>

        {/* Membership Upgrade */}
        {!user.is_member && (
          <Card className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-lg flex items-center">
                    <Crown className="w-5 h-5 mr-2" />
                    Upgrade to Premium
                  </h3>
                  <p className="text-sm opacity-90 mb-2">Get 2x rewards on all tasks!</p>
                  <ul className="text-sm opacity-90 space-y-1">
                    <li>• Double rewards on every task</li>
                    <li>• Priority customer support</li>
                    <li>• Exclusive premium tasks</li>
                    <li>• Lifetime membership for just ₹100</li>
                  </ul>
                </div>
              </div>
              <Button
                onClick={() => router.push("/membership")}
                variant="secondary"
                className="w-full mt-4 bg-white text-orange-600 hover:bg-gray-100"
              >
                Upgrade Now - ₹100
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            variant="outline"
            className="w-full justify-start bg-transparent"
            onClick={() => router.push("/settings")}
          >
            <Settings className="w-4 h-4 mr-3" />
            Account Settings
          </Button>

          <Button
            variant="outline"
            className="w-full justify-start text-red-600 border-red-200 hover:bg-red-50 bg-transparent"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4 mr-3" />
            Logout
          </Button>
        </div>
      </div>

      <BottomNav />
    </div>
  )
}
