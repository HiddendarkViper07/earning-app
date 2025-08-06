"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import LoadingScreen from "@/components/loading-screen"
import { supabase } from "@/lib/supabase"

export default function HomePage() {
  const [showLoading, setShowLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (session) {
      router.push("/dashboard")
    } else {
      router.push("/auth/login")
    }
  }

  const handleLoadingComplete = () => {
    setShowLoading(false)
  }

  if (showLoading) {
    return <LoadingScreen onComplete={handleLoadingComplete} />
  }

  return null
}
