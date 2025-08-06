"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import BottomNav from "@/components/bottom-nav"
import { supabase } from "@/lib/supabase"
import { formatCurrency } from "@/lib/utils"
import { toast } from "sonner"
import { motion, AnimatePresence } from "framer-motion"
import { Gift, Zap, Calendar, Star, Trophy, Sparkles } from "lucide-react"

interface SpinReward {
  id: string
  reward_type: string
  reward_value: number
  probability: number
}

interface DailyReward {
  day_number: number
  reward_amount: number
  claimed: boolean
  canClaim: boolean
}

export default function RewardsPage() {
  const [user, setUser] = useState<any>(null)
  const [spinRewards, setSpinRewards] = useState<SpinReward[]>([])
  const [dailyRewards, setDailyRewards] = useState<DailyReward[]>([])
  const [loading, setLoading] = useState(true)
  const [spinning, setSpinning] = useState(false)
  const [spinResult, setSpinResult] = useState<SpinReward | null>(null)
  const [rotation, setRotation] = useState(0)

  useEffect(() => {
    fetchRewardsData()
  }, [])

  const fetchRewardsData = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) return

      // Fetch user data
      const { data: userData } = await supabase.from("users").select("*").eq("id", session.user.id).single()

      setUser(userData)

      // Fetch spin rewards
      const { data: spinData } = await supabase.from("spin_rewards").select("*").eq("is_active", true)

      if (spinData) {
        setSpinRewards(spinData)
      }

      // Fetch daily rewards and check claim status
      const { data: dailyData } = await supabase
        .from("daily_rewards")
        .select("*")
        .eq("is_active", true)
        .order("day_number")

      if (dailyData && userData) {
        // Check which rewards have been claimed
        const { data: claimedRewards } = await supabase
          .from("user_daily_rewards")
          .select("day_number, reward_date")
          .eq("user_id", session.user.id)

        const today = new Date().toISOString().split("T")[0]
        const claimedToday = claimedRewards?.some((reward) => reward.reward_date === today)

        const rewardsWithStatus = dailyData.map((reward, index) => {
          const dayNumber = index + 1
          const isClaimed = claimedRewards?.some(
            (claimed) => claimed.day_number === dayNumber && claimed.reward_date === today,
          )
          const canClaim = dayNumber === userData.signin_streak + 1 && !claimedToday

          return {
            ...reward,
            claimed: isClaimed || false,
            canClaim: canClaim || false,
          }
        })

        setDailyRewards(rewardsWithStatus)
      }
    } catch (error) {
      toast.error("Failed to load rewards data")
    } finally {
      setLoading(false)
    }
  }

  const handleSpin = async () => {
    if (!user || user.daily_spin_used || spinning) return

    setSpinning(true)

    try {
      // Calculate random reward based on probabilities
      const random = Math.random() * 100
      let cumulativeProbability = 0
      let selectedReward: SpinReward | null = null

      for (const reward of spinRewards) {
        cumulativeProbability += reward.probability
        if (random <= cumulativeProbability) {
          selectedReward = reward
          break
        }
      }

      if (!selectedReward) {
        selectedReward = spinRewards[0] // Fallback
      }

      // Animate spin
      const newRotation = rotation + 1440 + Math.random() * 360 // At least 4 full rotations
      setRotation(newRotation)

      // Wait for animation
      setTimeout(async () => {
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession()
          if (!session || !selectedReward) return

          // Update user wallet and spin status
          const rewardAmount = selectedReward.reward_value
          const { error: updateError } = await supabase
            .from("users")
            .update({
              wallet_balance: user.wallet_balance + rewardAmount,
              total_earned: user.total_earned + rewardAmount,
              daily_spin_used: true,
            })
            .eq("id", session.user.id)

          if (updateError) throw updateError

          // Add transaction
          await supabase.from("transactions").insert({
            user_id: session.user.id,
            type: "daily_reward",
            amount: rewardAmount,
            description: `Daily spin reward: ${formatCurrency(rewardAmount)}`,
          })

          setSpinResult(selectedReward)
          setUser((prev) => ({
            ...prev,
            wallet_balance: prev.wallet_balance + rewardAmount,
            total_earned: prev.total_earned + rewardAmount,
            daily_spin_used: true,
          }))

          toast.success(`Congratulations! You won ${formatCurrency(rewardAmount)}!`)
        } catch (error) {
          toast.error("Failed to process spin reward")
        } finally {
          setSpinning(false)
        }
      }, 3000)
    } catch (error) {
      toast.error("Failed to spin wheel")
      setSpinning(false)
    }
  }

  const claimDailyReward = async (dayNumber: number, amount: number) => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) return

      const today = new Date().toISOString().split("T")[0]

      // Check if already claimed today
      const { data: existingClaim } = await supabase
        .from("user_daily_rewards")
        .select("id")
        .eq("user_id", session.user.id)
        .eq("reward_date", today)
        .single()

      if (existingClaim) {
        toast.error("You have already claimed a daily reward today!")
        return
      }

      // Record the daily reward claim
      const { error: claimError } = await supabase.from("user_daily_rewards").insert({
        user_id: session.user.id,
        reward_date: today,
        day_number: dayNumber,
        reward_amount: amount,
      })

      if (claimError) throw claimError

      // Update user wallet and streak
      const { error: updateError } = await supabase
        .from("users")
        .update({
          wallet_balance: user.wallet_balance + amount,
          total_earned: user.total_earned + amount,
          signin_streak: dayNumber,
          last_daily_signin: today,
        })
        .eq("id", session.user.id)

      if (updateError) throw updateError

      // Add transaction
      await supabase.from("transactions").insert({
        user_id: session.user.id,
        type: "daily_reward",
        amount: amount,
        description: `Day ${dayNumber} signin reward`,
      })

      setUser((prev) => ({
        ...prev,
        wallet_balance: prev.wallet_balance + amount,
        total_earned: prev.total_earned + amount,
        signin_streak: dayNumber,
        last_daily_signin: today,
      }))

      // Update daily rewards status
      setDailyRewards((prev) =>
        prev.map(
          (reward) =>
            reward.day_number === dayNumber
              ? { ...reward, claimed: true, canClaim: false }
              : { ...reward, canClaim: false }, // Disable other claims for today
        ),
      )

      toast.success(`Day ${dayNumber} reward claimed! +${formatCurrency(amount)}`)
    } catch (error: any) {
      if (error.code === "23505") {
        toast.error("You have already claimed this reward today!")
      } else {
        toast.error("Failed to claim daily reward")
      }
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
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white p-6 rounded-b-3xl">
        <h1 className="text-2xl font-bold mb-2">Daily Rewards</h1>
        <p className="text-purple-100">Spin the wheel and claim daily bonuses!</p>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">
        {/* Spin Wheel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-center">
              <Zap className="w-5 h-5 mr-2" />
              Lucky Spin Wheel
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <div className="relative w-64 h-64 mx-auto mb-6">
              {/* Wheel */}
              <motion.div
                className="w-full h-full rounded-full border-8 border-gray-300 relative overflow-hidden"
                style={{
                  background: `conic-gradient(
                    #ff6b6b 0deg 60deg,
                    #4ecdc4 60deg 120deg,
                    #45b7d1 120deg 180deg,
                    #96ceb4 180deg 240deg,
                    #feca57 240deg 300deg,
                    #ff9ff3 300deg 360deg
                  )`,
                }}
                animate={{ rotate: rotation }}
                transition={{ duration: 3, ease: "easeOut" }}
              >
                {/* Wheel segments with rewards */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-white font-bold text-lg">SPIN</div>
                </div>
              </motion.div>

              {/* Pointer */}
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-2">
                <div className="w-0 h-0 border-l-4 border-r-4 border-b-8 border-l-transparent border-r-transparent border-b-gray-800"></div>
              </div>
            </div>

            {user?.daily_spin_used ? (
              <div className="text-center">
                <Badge className="mb-4 bg-gray-500">
                  <Star className="w-4 h-4 mr-1" />
                  Spin Used Today
                </Badge>
                <p className="text-gray-500">Come back tomorrow for another spin!</p>
              </div>
            ) : (
              <Button
                onClick={handleSpin}
                disabled={spinning}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                size="lg"
              >
                {spinning ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                      className="mr-2"
                    >
                      <Sparkles className="w-5 h-5" />
                    </motion.div>
                    Spinning...
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5 mr-2" />
                    Spin Now - Free!
                  </>
                )}
              </Button>
            )}

            {/* Possible Rewards */}
            <div className="mt-6 grid grid-cols-3 gap-2 text-xs">
              {spinRewards.map((reward, index) => (
                <div key={reward.id} className="bg-gray-100 p-2 rounded">
                  <p className="font-medium">{formatCurrency(reward.reward_value)}</p>
                  <p className="text-gray-500">{reward.probability}%</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Daily Check-in Rewards */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              7-Day Check-in Rewards
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2">
              {dailyRewards.map((reward) => {
                return (
                  <div
                    key={reward.day_number}
                    className={`
                      p-3 rounded-lg text-center border-2 transition-all
                      ${
                        reward.claimed
                          ? "bg-green-100 border-green-300"
                          : reward.canClaim
                            ? "bg-blue-100 border-blue-300 animate-pulse"
                            : "bg-gray-100 border-gray-200"
                      }
                    `}
                  >
                    <div className="text-xs font-medium mb-1">Day {reward.day_number}</div>
                    <div className="text-sm font-bold text-green-600">{formatCurrency(reward.reward_amount)}</div>
                    {reward.claimed && <Trophy className="w-4 h-4 text-green-600 mx-auto mt-1" />}
                    {reward.canClaim && (
                      <Button
                        size="sm"
                        className="mt-2 text-xs py-1 px-2 h-6"
                        onClick={() => claimDailyReward(reward.day_number, reward.reward_amount)}
                      >
                        Claim
                      </Button>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="mt-4 text-center text-sm text-gray-600">
              <p>
                Current Streak: <span className="font-bold text-blue-600">{user?.signin_streak || 0} days</span>
              </p>
              <p>Sign in daily to unlock bigger rewards!</p>
              <p className="text-xs text-orange-600 mt-2">
                ⚠️ You can only claim one reward per day. Come back tomorrow for the next reward!
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Spin Result Modal */}
      <AnimatePresence>
        {spinResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setSpinResult(null)}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className="bg-white rounded-2xl p-8 text-center max-w-sm w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Gift className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold mb-2">Congratulations!</h3>
              <p className="text-gray-600 mb-4">You won</p>
              <p className="text-3xl font-bold text-green-600 mb-6">{formatCurrency(spinResult.reward_value)}</p>
              <Button onClick={() => setSpinResult(null)} className="w-full">
                Awesome!
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomNav />
    </div>
  )
}
