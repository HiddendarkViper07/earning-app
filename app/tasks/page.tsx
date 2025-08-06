"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import BottomNav from "@/components/bottom-nav"
import { supabase } from "@/lib/supabase"
import { formatCurrency } from "@/lib/utils"
import { toast } from "sonner"
import { ExternalLink, CheckCircle, Clock, Star, Play, Download, Users, FileText } from "lucide-react"
import Image from "next/image"

interface Task {
  id: string
  title: string
  description: string
  task_type: string
  reward_amount: number
  external_url: string
  image_url: string
  is_active: boolean
  completed?: boolean
}

interface User {
  is_member: boolean
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [completingTask, setCompletingTask] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) return

      // Fetch user data
      const { data: userData } = await supabase.from("users").select("is_member").eq("id", session.user.id).single()

      setUser(userData)

      // Fetch tasks with completion status
      const { data: tasksData, error: tasksError } = await supabase
        .from("tasks")
        .select(`
          *,
          user_task_completions!left(id)
        `)
        .eq("is_active", true)

      if (tasksError) throw tasksError

      // Check which tasks are completed by current user
      const { data: completions } = await supabase
        .from("user_task_completions")
        .select("task_id")
        .eq("user_id", session.user.id)

      const completedTaskIds = new Set(completions?.map((c) => c.task_id) || [])

      const tasksWithStatus = tasksData.map((task) => ({
        ...task,
        completed: completedTaskIds.has(task.id),
      }))

      setTasks(tasksWithStatus)
    } catch (error) {
      toast.error("Failed to load tasks")
    } finally {
      setLoading(false)
    }
  }

  const handleCompleteTask = async (task: Task) => {
    if (!user) return

    setCompletingTask(task.id)

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) return

      // Open external URL if provided
      if (task.external_url) {
        window.open(task.external_url, "_blank")
      }

      // Calculate reward (2x for premium members)
      const rewardAmount = user.is_member ? task.reward_amount * 2 : task.reward_amount

      // Mark task as completed
      const { error: completionError } = await supabase.from("user_task_completions").insert({
        user_id: session.user.id,
        task_id: task.id,
        reward_earned: rewardAmount,
      })

      if (completionError) throw completionError

      // Update user wallet
      const { error: walletError } = await supabase.rpc("update_user_wallet", {
        user_id: session.user.id,
        amount: rewardAmount,
      })

      if (walletError) throw walletError

      // Add transaction record
      await supabase.from("transactions").insert({
        user_id: session.user.id,
        type: "earning",
        amount: rewardAmount,
        description: `Completed task: ${task.title}`,
      })

      // Update local state
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, completed: true } : t)))

      toast.success(`Task completed! Earned ${formatCurrency(rewardAmount)}`)
    } catch (error: any) {
      if (error.code === "23505") {
        toast.error("Task already completed")
      } else {
        toast.error("Failed to complete task")
      }
    } finally {
      setCompletingTask(null)
    }
  }

  const getTaskIcon = (taskType: string) => {
    switch (taskType) {
      case "survey":
        return <FileText className="w-5 h-5" />
      case "ad_view":
        return <Play className="w-5 h-5" />
      case "social_follow":
        return <Users className="w-5 h-5" />
      case "app_download":
        return <Download className="w-5 h-5" />
      default:
        return <Star className="w-5 h-5" />
    }
  }

  const getTaskTypeLabel = (taskType: string) => {
    switch (taskType) {
      case "survey":
        return "Survey"
      case "ad_view":
        return "Watch Ad"
      case "social_follow":
        return "Social Follow"
      case "app_download":
        return "App Download"
      case "daily_signin":
        return "Daily Signin"
      default:
        return "Task"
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
        <h1 className="text-2xl font-bold mb-2">Available Tasks</h1>
        <p className="text-blue-100">Complete tasks to earn rewards</p>
        {user?.is_member && <Badge className="mt-2 bg-yellow-500 text-yellow-900">Premium Member - 2x Rewards!</Badge>}
      </div>

      {/* Tasks List */}
      <div className="p-6 space-y-4">
        {tasks.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">No Tasks Available</h3>
              <p className="text-gray-500">Check back later for new earning opportunities!</p>
            </CardContent>
          </Card>
        ) : (
          tasks.map((task) => (
            <Card key={task.id} className={task.completed ? "opacity-75" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start space-x-4">
                  <div className="relative">
                    <Image
                      src={task.image_url || "/placeholder.svg"}
                      alt={task.title}
                      width={60}
                      height={60}
                      className="rounded-lg object-cover"
                    />
                    <div className="absolute -top-2 -right-2 bg-blue-600 text-white rounded-full p-1">
                      {getTaskIcon(task.task_type)}
                    </div>
                  </div>

                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">{task.title}</h3>
                        <Badge variant="secondary" className="text-xs">
                          {getTaskTypeLabel(task.task_type)}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600">
                          {formatCurrency(user?.is_member ? task.reward_amount * 2 : task.reward_amount)}
                        </p>
                        {user?.is_member && (
                          <p className="text-xs text-gray-500 line-through">{formatCurrency(task.reward_amount)}</p>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-gray-600 mb-3">{task.description}</p>

                    {task.completed ? (
                      <div className="flex items-center text-green-600">
                        <CheckCircle className="w-4 h-4 mr-2" />
                        <span className="text-sm font-medium">Completed</span>
                      </div>
                    ) : (
                      <Button
                        onClick={() => handleCompleteTask(task)}
                        disabled={completingTask === task.id}
                        className="w-full"
                      >
                        {completingTask === task.id ? (
                          "Processing..."
                        ) : (
                          <>
                            Start Task
                            <ExternalLink className="w-4 h-4 ml-2" />
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <BottomNav />
    </div>
  )
}
